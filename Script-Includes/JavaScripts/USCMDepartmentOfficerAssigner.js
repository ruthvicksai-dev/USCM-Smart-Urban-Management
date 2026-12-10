var USCMDepartmentOfficerAssigner = Class.create();

USCMDepartmentOfficerAssigner.prototype = {

    initialize: function() {
    },

    assignOfficer: function(complaint) {

        var groupId = complaint.getValue('assignment_group');

        if (!groupId) {
            return this._markPending(
                complaint,
                'No assignment group available.'
            );
        }

        // Find the rotation record for this department.
        var rotation = new GlideRecord(
            'x_snc_smart_urba_0_uscm_department_officer_rotation'
        );

        rotation.addQuery('assignment_group', groupId);
        rotation.addQuery('active', true);
        rotation.setLimit(1);
        rotation.query();

        if (!rotation.next()) {
            return this._markPending(
                complaint,
                'No active officer rotation record for department.'
            );
        }

        // Find active department officers.
        var officers = [];

        var member = new GlideRecord('sys_user_grmember');
        member.addQuery('group', groupId);
        member.query();

        while (member.next()) {

            var userId = member.getValue('user');

            var user = new GlideRecord('sys_user');

            if (!user.get(userId)) {
                continue;
            }

            if (user.getValue('active') != '1') {
                continue;
            }

            // Verify department officer role.
            var roleCheck = new GlideRecord('sys_user_has_role');

            roleCheck.addQuery('user', userId);
            roleCheck.addQuery(
                'role.name',
                'x_snc_smart_urba_0.department_officer'
            );

            roleCheck.setLimit(1);
            roleCheck.query();

            if (roleCheck.next()) {
                officers.push(userId);
            }
        }

        // No eligible officer found.
        if (officers.length == 0) {
            return this._markPending(
                complaint,
                'No active department officers found.'
            );
        }

        // Sort for consistent rotation.
        officers.sort();

        // Read the independent officer rotation index.
        var index = parseInt(
            rotation.getValue('next_officer_index'), 10
        );

        if (isNaN(index) || index < 0) {
            index = 0;
        }

        var selectedIndex = index % officers.length;
        var selectedOfficer = officers[selectedIndex];

        // Assign the department officer.
        complaint.setValue(
            'assigned_department_officer',
            selectedOfficer
        );

        complaint.setValue(
            'officer_assignment_pending',
            false
        );

        // Advance only the officer rotation.
        rotation.setValue(
            'next_officer_index',
            (selectedIndex + 1) % officers.length
        );

        rotation.update();

        gs.info(
            'USCM: Department officer assigned to complaint ' +
            complaint.getValue('number') +
            ' | Officer: ' + selectedOfficer
        );

        return true;
    },

    _markPending: function(complaint, reason) {

        complaint.setValue(
            'assigned_department_officer',
            ''
        );

        complaint.setValue(
            'officer_assignment_pending',
            true
        );

        gs.warn(
            'USCM: Supervisor officer assignment required. ' +
            'Complaint: ' + complaint.getValue('number') +
            ' | Reason: ' + reason
        );

        return false;
    },

    type: 'USCMDepartmentOfficerAssigner'
};
