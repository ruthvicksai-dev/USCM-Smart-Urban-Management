function onChange(control, oldValue, newValue, isLoading) {

    if (isLoading || oldValue === newValue) {
        return;
    }

    g_form.clearValue('service_subcategory');

}