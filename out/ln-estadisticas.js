function EstadisticasComponente(datos, idClub, idEquipo, key, idComponente = "", rutaJugador, nombreJugador) {
    $(".ec-imgEquipo").attr("src", "/escudos/" + idClub + "/" + idEquipo);
    $(".ec-imgJugador").attr("src", "/fotos/" + idComponente);

    $(".link-detalle-jugador").attr("href", "/" + rutaJugador + "/" + idClub + "/" + idEquipo + "/" + idComponente+"/"+ nombreJugador)

    if (!datos.NombreCompleto) datos.NombreCompleto = "TOTALES";
    if (datos.Dorsal) {
        $(".ec-dorsal").text(datos.Dorsal);
    } else {
        $(".dorsal").addClass("d-none");
    }

    $(".ec-nombreJugador").text(datos.NombreCompleto);


    $(".ec-min").text(datos.TiempoJuego);
    $(".ec-pt").text(datos.Puntos);
    $(".ec-rt").text(datos.RebotesTotales);
    $(".ec-as").text(datos.Asistencias);
    $(".ec-fp").text(datos.FaltaCometida);
    $(".ec-rec").text(datos.Recuperaciones);
    $(".ec-per").text(datos.Perdidas);
    $(".ec-tap").text(datos.TaponCometido);
    $(".ec-val").text(datos.Valoracion);

    $(".ventanaEmergenteEstadisticas").removeClass("d-none");
}

function CerrarVentanaEstadisticas() {
    $(".ventanaEmergenteEstadisticas").addClass("d-none");

    $(".ec-imgEquipo").attr("src", "~/imgs/no-img/equipo.svg");
    $(".ec-imgJugador").attr("src", "~/imgs/no-img/persona.svg");

    $(".ec-nombreJugador").text("");
    $(".ec-dorsal").text("X");
    $(".dorsal").removeClass("d-none");


    $(".ec-min").text("X");
    $(".ec-pt").text("X");
    $(".ec-rt").text("X");
    $(".ec-as").text("X");
    $(".ec-fp").text("X");
    $(".ec-rec").text("X");
    $(".ec-per").text("X");
    $(".ec-tap").text("X");
    $(".ec-val").text("X");
}