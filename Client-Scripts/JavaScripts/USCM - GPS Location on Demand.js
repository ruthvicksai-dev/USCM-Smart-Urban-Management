
function onChange(control, oldValue, newValue, isLoading) {
    if (isLoading) {
        return;
    }

    if (String(newValue) !== 'true' &&
        String(newValue) !== '1') {
        return;
    }

    if (typeof navigator === 'undefined' ||
        !navigator.geolocation) {

        g_form.addInfoMessage(
            'Automatic location unavailable. Enter coordinates manually or use Street / Landmark.'
        );
        return;
    }

    g_form.addInfoMessage('Fetching your location...');

    navigator.geolocation.getCurrentPosition(
        function(position) {

            var selected = String(
                g_form.getValue('capture_my_current_location')
            );

            if (selected !== 'true' && selected !== '1') {
                return;
            }

            g_form.setValue(
                'latitude',
                position.coords.latitude.toFixed(6)
            );

            g_form.setValue(
                'longitude',
                position.coords.longitude.toFixed(6)
            );

            g_form.addInfoMessage(
                'Location captured successfully.'
            );
        },

        function(error) {

            var message;

            if (error.code === 1) {
                message = 'Location permission denied.';
            } else if (error.code === 2) {
                message = 'Current location unavailable.';
            } else if (error.code === 3) {
                message = 'Location request timed out.';
            } else {
                message = 'Unable to capture location.';
            }

            g_form.addInfoMessage(
                message +
                ' Enter coordinates manually or use Street / Landmark.'
            );

            g_form.setValue(
                'capture_my_current_location',
                'false'
            );
        },

        {
            enableHighAccuracy: false,
            timeout: 20000,
            maximumAge: 0
        }
    );
}
