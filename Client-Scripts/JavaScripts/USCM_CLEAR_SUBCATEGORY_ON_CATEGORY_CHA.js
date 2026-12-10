function onChange(control, oldValue, newValue, isLoading, isTemplate) {

    if (isLoading || oldValue === newValue) {
        return;
    }

    g_form.clearValue('service_subcategory');

}