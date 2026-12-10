
var USCMIoTComplaintManager = Class.create();

USCMIoTComplaintManager.prototype = {

    initialize: function() {
        this.issueTable =
            'x_snc_smart_urba_0_urban_service_issue';

        this.readingTable =
            'x_snc_smart_urba_0_sensor_reading';

        this.assetTable =
            'x_snc_smart_urba_0_service_asset';

        this.configTable =
            'x_snc_smart_urba_0_sensor_configuration';
    },

    processReading: function(readingId) {

        try {

            // 1. Retrieve stored sensor reading
            var reading = new GlideRecord(
                this.readingTable
            );

            if (!reading.get(readingId)) {
                return this._fail(
                    'Sensor reading not found'
                );
            }

            // 2. Process critical readings only
            if (reading.getValue('status') !== 'critical') {
                return {
                    success: true,
                    complaint_generated: false,
                    message: 'Reading is not critical'
                };
            }

            // 3. Retrieve trusted sensor configuration
            var config = new GlideRecord(
                this.configTable
            );

            config.addQuery(
                'sensor_id',
                reading.getValue('sensor_id')
            );

            config.addQuery('active', true);
            config.setLimit(1);
            config.query();

            if (!config.next()) {
                return this._fail(
                    'Active sensor configuration not found'
                );
            }

            if (config.getValue(
                'auto_generate_complaint') !== '1') {

                return {
                    success: true,
                    complaint_generated: false,
                    message: 'Complaint automation disabled'
                };
            }

            // 4. Verify trusted sensor mapping
            if (config.getValue('service_asset') !==
                reading.getValue('service_asset') ||
                config.getValue('sensor_type') !==
                reading.getValue('sensor_type') ||
                config.getValue('unit') !==
                reading.getValue('unit')) {

                return this._fail(
                    'Sensor configuration mismatch'
                );
            }

            // 5. Retrieve associated asset
            var asset = new GlideRecord(
                this.assetTable
            );

            if (!asset.get(
                reading.getValue('service_asset')
            ) || asset.getValue('active') !== '1') {

                return this._fail(
                    'Service Asset is invalid or inactive'
                );
            }

            // 6. Prevent reprocessing a linked reading
            var linkedId =
                reading.getValue('related_complaint');

            if (linkedId) {

                var linked = new GlideRecord(
                    this.issueTable
                );

                if (linked.get(linkedId)) {
                    return {
                        success: true,
                        complaint_generated: false,
                        duplicate_prevented: true,
                        complaint_sys_id: linkedId,
                        complaint_number:
                            linked.getValue('number'),
                        message: 'Reading already linked'
                    };
                }
            }

            // 7. Check existing unresolved IoT complaint
            var existing = new GlideRecord(
                this.issueTable
            );

            existing.addQuery(
                'service_asset',
                asset.getUniqueValue()
            );

            existing.addQuery('source', 'iot_sensor');
            existing.addQuery('state', 'NOT IN', '3,7');

            existing.orderByDesc('sys_created_on');
            existing.setLimit(1);
            existing.query();

            if (existing.next()) {

                if (!this._linkReading(
                    reading,
                    existing.getUniqueValue(),
                    false
                )) {
                    return this._fail(
                        'Unable to link existing complaint'
                    );
                }

                return {
                    success: true,
                    complaint_generated: false,
                    duplicate_prevented: true,
                    complaint_sys_id:
                        existing.getUniqueValue(),
                    complaint_number:
                        existing.getValue('number'),
                    message:
                        'Existing IoT complaint reused'
                };
            }

            // 8. Prepare complaint details
            var sensorId =
                reading.getValue('sensor_id');

            var sensorType =
                reading.getDisplayValue('sensor_type');

            var assetName =
                asset.getValue('asset_name');

            var readingValue =
                reading.getValue('reading_value');

            var unit =
                reading.getValue('unit');

            var threshold =
                reading.getValue('threshold_value');

            var title =
                'IoT Alert - Critical ' +
                sensorType + ' - ' + assetName;

            var description =
                'Automatically generated IoT complaint.\n\n' +
                'Sensor ID: ' + sensorId + '\n' +
                'Sensor Type: ' + sensorType + '\n' +
                'Service Asset: ' + assetName + '\n' +
                'Reading: ' + readingValue +
                    ' ' + unit + '\n' +
                'Critical Threshold: ' +
                    threshold + ' ' + unit + '\n' +
                'Recorded At: ' +
                    reading.getDisplayValue(
                        'recorded_at') + '\n\n' +
                'Municipal inspection and corrective ' +
                'action are required.';

            // 9. Create Urban Service Issue
            var issue = new GlideRecord(
                this.issueTable
            );

            issue.initialize();

            issue.setValue(
                'short_description',
                title.substring(0, 160)
            );

            issue.setValue(
                'description',
                description
            );

            issue.setValue(
                'service_asset',
                asset.getUniqueValue()
            );

            issue.setValue(
                'service_category',
                asset.getValue('service_category')
            );

            issue.setValue(
                'service_area',
                asset.getValue('service_area')
            );

            issue.setValue(
                'street_landmark',
                asset.getValue('street_landmark')
            );

            if (issue.isValidField('latitude') &&
                asset.getValue('latitude')) {

                issue.setValue(
                    'latitude',
                    asset.getValue('latitude')
                );
            }

            if (issue.isValidField('longitude') &&
                asset.getValue('longitude')) {

                issue.setValue(
                    'longitude',
                    asset.getValue('longitude')
                );
            }

            issue.setValue('source', 'iot_sensor');
            issue.setValue('severity', 'critical');
            issue.setValue('state', '1');
            issue.setValue('active', true);

            issue.setValue(
                'verification_status',
                'not_requested'
            );

            // Existing Business Rules remain enabled
            var issueId = issue.insert();

            if (!issueId) {
                return this._fail(
                    'Unable to create IoT complaint'
                );
            }

            // 10. Link newly generated complaint
            if (!this._linkReading(
                reading,
                issueId,
                true
            )) {

                gs.error(
                    'USCM IoT: Complaint created but ' +
                    'reading link failed. Complaint: ' +
                    issueId
                );

                return {
                    success: false,
                    complaint_generated: true,
                    complaint_sys_id: String(issueId),
                    message:
                        'Complaint created but linking failed'
                };
            }

            return {
                success: true,
                complaint_generated: true,
                duplicate_prevented: false,
                complaint_sys_id: String(issueId),
                complaint_number:
                    issue.getValue('number'),
                message:
                    'IoT complaint created successfully'
            };

        } catch (ex) {

            gs.error(
                'USCM IoT Complaint Manager Error: ' +
                ex.message
            );

            return this._fail(
                'Internal complaint processing error'
            );
        }
    },

    _linkReading: function(reading, issueId, generated) {

        reading.setValue(
            'related_complaint',
            issueId
        );

        reading.setValue(
            'complaint_generated',
            generated
        );

        return !!reading.update();
    },

    _fail: function(message) {

        return {
            success: false,
            complaint_generated: false,
            message: message
        };
    },

    type: 'USCMIoTComplaintManager'
};