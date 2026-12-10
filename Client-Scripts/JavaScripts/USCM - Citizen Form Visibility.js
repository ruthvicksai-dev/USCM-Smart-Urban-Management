function onLoad() {
    var scope = 'x_snc_smart_urba_0.';

    var isCitizen = g_user.hasRole(scope + 'user');

    var isStaff =
        g_user.hasRole('admin') ||
        g_user.hasRole(scope + 'admin') ||
        g_user.hasRole(scope + 'supervisor') ||
        g_user.hasRole(scope + 'department_officer') ||
        g_user.hasRole(scope + 'field_worker') ||
        g_user.hasRole(scope + 'iot_integration');

    if (!isCitizen || isStaff) {
        return;
    }  
if (g_form.isNewRecord()) {
    g_form.setValue('source', 'citizen');
}
g_form.setDisplay('source', false);
    var hiddenFields = [
        'active',
        'source',
        'assignment_group',
        'assigned_to',
		'priority',
        'impact',
        'urgency',
        'ai_status',
        'ai_confidence',
        'ai_summary',
        'reopen_count'
    ];

    for (var i = 0; i < hiddenFields.length; i++) {
        g_form.setDisplay(hiddenFields[i], false);
    }

    g_form.setSectionDisplay('ai_analysis', false);

var state = g_form.getValue('state');

var showResolution =
    !g_form.isNewRecord() &&
    (state == '13' || state == '3');

g_form.setSectionDisplay(
    'resolution_citizenverification',
    showResolution
);
    if (g_form.isNewRecord()) {

        var newRecordFields = [
            'number',
            'citizen',
            'state',
            'severity',
            'resolution_notes',
            'resolved_at',
            'verified_at',
            'verification_status',
            'citizen_feedback',
            'opened_at',
            'opened_by',
            'closed_at',
            'closed_by'
        ];

        for (var j = 0; j < newRecordFields.length; j++) {
            g_form.setDisplay(newRecordFields[j], false);
        }
  
     g_form.setSectionDisplay('assignment_andtracking', false);
     g_form.setSectionDisplay('resolution_citizenverification', false);
    }
}
