
function onLoad() {
    if (typeof navigator !== 'undefined' &&
        navigator.geolocation) {

        navigator.geolocation.getCurrentPosition(
            function(position) {
                g_form.setValue('latitude',
                    position.coords.latitude.toFixed(6));

                g_form.setValue('longitude',
                    position.coords.longitude.toFixed(6));
            },
            function(error) {
                g_form.addInfoMessage(
                    'GPS location unavailable. You can still submit your complaint.'
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }
}
