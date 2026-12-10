
var USCMCitizenVerification = Class.create();

USCMCitizenVerification.prototype = {

    initialize: function() {
    },

    verify: function(sysId, decision, feedback) {

        var result = {
            success: false,
            message: ''
        };

        // 1. Authorization
        if (!gs.getSession().isLoggedIn() ||
            !gs.hasRole('x_snc_smart_urba_0.user')) {

            result.message = 'Unauthorized access.';
            return result;
        }

        // 2. Validate complaint ID
        if (!sysId || !/^[0-9a-f]{32}$/i.test(sysId)) {
            result.message = 'Invalid complaint.';
            return result;
        }

        // 3. Validate decision
        if (decision !== 'accept' &&
            decision !== 'reject') {

            result.message = 'Invalid verification action.';
            return result;
        }

        feedback = String(feedback || '').trim();

        if (feedback.length > 1000) {
            result.message =
                'Feedback cannot exceed 1000 characters.';
            return result;
        }

        if (decision === 'reject' && !feedback) {
            result.message =
                'Please provide a reason for rejection.';
            return result;
        }

        // 4. Retrieve and validate complaint
        var issue = new GlideRecord(
            'x_snc_smart_urba_0_urban_service_issue'
        );

        if (!issue.get(sysId) ||
            issue.getValue('citizen') != gs.getUserID() ||
            issue.getValue('state') != '13' ||
            issue.getValue('verification_status') != 'pending') {

            result.message =
                'You are not authorized to verify this complaint.';

            return result;
        }

        // 5. Update complaint verification details
        issue.setValue('citizen_feedback', feedback);
        issue.setValue('verified_at', new GlideDateTime());

        if (decision === 'accept') {

            issue.setValue('verification_status', 'accepted');
            issue.setValue('state', '3');

        } else {

            var reopenCount = parseInt(
                issue.getValue('reopen_count'), 10
            ) || 0;

            issue.setValue('verification_status', 'rejected');
            issue.setValue('reopen_count', reopenCount + 1);
            issue.setValue('state', '14');
            issue.setValue('active', true);
        }

        if (!issue.update()) {
            result.message =
                'Unable to update the complaint.';
            return result;
        }

        // 6. Update associated Work Order after rejection
        if (decision === 'reject') {

            var workOrder = new GlideRecord(
                'x_snc_smart_urba_0_uscm_work_order'
            );

            workOrder.addQuery(
                'u_related_complaint',
                sysId
            );

            // Find the most recent completed Work Order
            workOrder.addQuery('state', '3');
            workOrder.orderByDesc('sys_created_on');
            workOrder.setLimit(1);
            workOrder.query();

            if (workOrder.next()) {

                workOrder.setValue(
                    'u_verification_status',
                    'failed'
                );

                workOrder.setValue(
                    'u_verification_notes',
                    feedback
                );

                if (!workOrder.update()) {
                    gs.error(
                        'USCM P5: Failed to update Work Order ' +
                        workOrder.getValue('number') +
                        ' after citizen rejection.'
                    );
                }

            } else {

                gs.error(
                    'USCM P5: No completed Work Order found for ' +
                    'rejected complaint ' +
                    issue.getValue('number')
                );
            }
        }

        // 7. Return result
        result.success = true;

        if (decision === 'accept') {

            result.message =
                'Resolution accepted. Your complaint has been closed.';

        } else {

            result.message =
                'Resolution rejected. Your complaint has been reopened.';

        }

        return result;
    },

    type: 'USCMCitizenVerification'
};
