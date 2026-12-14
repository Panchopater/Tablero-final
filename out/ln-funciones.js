/*******************************************
 * LAZYLOAD
 * 17.4.0
 * https://www.andreaverlicchi.eu/vanilla-lazyload/
 * https://github.com/verlok/vanilla-lazyload
 *******************************************
 */
!function (t, n) { "object" == typeof exports && "undefined" != typeof module ? module.exports = n() : "function" == typeof define && define.amd ? define(n) : (t = "undefined" != typeof globalThis ? globalThis : t || self).LazyLoad = n() }(this, (function () { "use strict"; function t() { return (t = Object.assign || function (t) { for (var n = 1; n < arguments.length; n++) { var e = arguments[n]; for (var i in e) Object.prototype.hasOwnProperty.call(e, i) && (t[i] = e[i]) } return t }).apply(this, arguments) } var n = "undefined" != typeof window, e = n && !("onscroll" in window) || "undefined" != typeof navigator && /(gle|ing|ro)bot|crawl|spider/i.test(navigator.userAgent), i = n && "IntersectionObserver" in window, o = n && "classList" in document.createElement("p"), r = n && window.devicePixelRatio > 1, a = { elements_selector: ".lazy", container: e || n ? document : null, threshold: 300, thresholds: null, data_src: "src", data_srcset: "srcset", data_sizes: "sizes", data_bg: "bg", data_bg_hidpi: "bg-hidpi", data_bg_multi: "bg-multi", data_bg_multi_hidpi: "bg-multi-hidpi", data_poster: "poster", class_applied: "applied", class_loading: "loading", class_loaded: "loaded", class_error: "error", class_entered: "entered", class_exited: "exited", unobserve_completed: !0, unobserve_entered: !1, cancel_on_exit: !0, callback_enter: null, callback_exit: null, callback_applied: null, callback_loading: null, callback_loaded: null, callback_error: null, callback_finish: null, callback_cancel: null, use_native: !1 }, c = function (n) { return t({}, a, n) }, s = function (t, n) { var e, i = "LazyLoad::Initialized", o = new t(n); try { e = new CustomEvent(i, { detail: { instance: o } }) } catch (t) { (e = document.createEvent("CustomEvent")).initCustomEvent(i, !1, !1, { instance: o }) } window.dispatchEvent(e) }, l = "loading", u = "loaded", d = "applied", f = "error", _ = "native", g = "data-", v = "ll-status", b = function (t, n) { return t.getAttribute(g + n) }, p = function (t) { return b(t, v) }, h = function (t, n) { return function (t, n, e) { var i = "data-ll-status"; null !== e ? t.setAttribute(i, e) : t.removeAttribute(i) }(t, 0, n) }, m = function (t) { return h(t, null) }, E = function (t) { return null === p(t) }, y = function (t) { return p(t) === _ }, I = [l, u, d, f], A = function (t, n, e, i) { t && (void 0 === i ? void 0 === e ? t(n) : t(n, e) : t(n, e, i)) }, L = function (t, n) { o ? t.classList.add(n) : t.className += (t.className ? " " : "") + n }, w = function (t, n) { o ? t.classList.remove(n) : t.className = t.className.replace(new RegExp("(^|\\s+)" + n + "(\\s+|$)"), " ").replace(/^\s+/, "").replace(/\s+$/, "") }, k = function (t) { return t.llTempImage }, O = function (t, n) { if (n) { var e = n._observer; e && e.unobserve(t) } }, x = function (t, n) { t && (t.loadingCount += n) }, z = function (t, n) { t && (t.toLoadCount = n) }, C = function (t) { for (var n, e = [], i = 0; n = t.children[i]; i += 1)"SOURCE" === n.tagName && e.push(n); return e }, N = function (t, n, e) { e && t.setAttribute(n, e) }, M = function (t, n) { t.removeAttribute(n) }, R = function (t) { return !!t.llOriginalAttrs }, T = function (t) { if (!R(t)) { var n = {}; n.src = t.getAttribute("src"), n.srcset = t.getAttribute("srcset"), n.sizes = t.getAttribute("sizes"), t.llOriginalAttrs = n } }, G = function (t) { if (R(t)) { var n = t.llOriginalAttrs; N(t, "src", n.src), N(t, "srcset", n.srcset), N(t, "sizes", n.sizes) } }, D = function (t, n) { N(t, "sizes", b(t, n.data_sizes)), N(t, "srcset", b(t, n.data_srcset)), N(t, "src", b(t, n.data_src)) }, V = function (t) { M(t, "src"), M(t, "srcset"), M(t, "sizes") }, j = function (t, n) { var e = t.parentNode; e && "PICTURE" === e.tagName && C(e).forEach(n) }, F = { IMG: function (t, n) { j(t, (function (t) { T(t), D(t, n) })), T(t), D(t, n) }, IFRAME: function (t, n) { N(t, "src", b(t, n.data_src)) }, VIDEO: function (t, n) { !function (t, e) { C(t).forEach((function (t) { N(t, "src", b(t, n.data_src)) })) }(t), N(t, "poster", b(t, n.data_poster)), N(t, "src", b(t, n.data_src)), t.load() } }, P = function (t, n) { var e = F[t.tagName]; e && e(t, n) }, S = function (t, n, e) { x(e, 1), L(t, n.class_loading), h(t, l), A(n.callback_loading, t, e) }, U = ["IMG", "IFRAME", "VIDEO"], $ = function (t, n) { !n || function (t) { return t.loadingCount > 0 }(n) || function (t) { return t.toLoadCount > 0 }(n) || A(t.callback_finish, n) }, q = function (t, n, e) { t.addEventListener(n, e), t.llEvLisnrs[n] = e }, H = function (t, n, e) { t.removeEventListener(n, e) }, B = function (t) { return !!t.llEvLisnrs }, J = function (t) { if (B(t)) { var n = t.llEvLisnrs; for (var e in n) { var i = n[e]; H(t, e, i) } delete t.llEvLisnrs } }, K = function (t, n, e) { !function (t) { delete t.llTempImage }(t), x(e, -1), function (t) { t && (t.toLoadCount -= 1) }(e), w(t, n.class_loading), n.unobserve_completed && O(t, e) }, Q = function (t, n, e) { var i = k(t) || t; B(i) || function (t, n, e) { B(t) || (t.llEvLisnrs = {}); var i = "VIDEO" === t.tagName ? "loadeddata" : "load"; q(t, i, n), q(t, "error", e) }(i, (function (o) { !function (t, n, e, i) { var o = y(n); K(n, e, i), L(n, e.class_loaded), h(n, u), A(e.callback_loaded, n, i), o || $(e, i) }(0, t, n, e), J(i) }), (function (o) { !function (t, n, e, i) { var o = y(n); K(n, e, i), L(n, e.class_error), h(n, f), A(e.callback_error, n, i), o || $(e, i) }(0, t, n, e), J(i) })) }, W = function (t, n, e) { !function (t) { t.llTempImage = document.createElement("IMG") }(t), Q(t, n, e), function (t, n, e) { var i = b(t, n.data_bg), o = b(t, n.data_bg_hidpi), a = r && o ? o : i; a && (t.style.backgroundImage = 'url("'.concat(a, '")'), k(t).setAttribute("src", a), S(t, n, e)) }(t, n, e), function (t, n, e) { var i = b(t, n.data_bg_multi), o = b(t, n.data_bg_multi_hidpi), a = r && o ? o : i; a && (t.style.backgroundImage = a, function (t, n, e) { L(t, n.class_applied), h(t, d), n.unobserve_completed && O(t, n), A(n.callback_applied, t, e) }(t, n, e)) }(t, n, e) }, X = function (t, n, e) { !function (t) { return U.indexOf(t.tagName) > -1 }(t) ? W(t, n, e) : function (t, n, e) { Q(t, n, e), P(t, n), S(t, n, e) }(t, n, e) }, Y = ["IMG", "IFRAME", "VIDEO"], Z = function (t) { return t.use_native && "loading" in HTMLImageElement.prototype }, tt = function (t, n, e) { t.forEach((function (t) { return function (t) { return t.isIntersecting || t.intersectionRatio > 0 }(t) ? function (t, n, e, i) { var o = function (t) { return I.indexOf(p(t)) >= 0 }(t); h(t, "entered"), L(t, e.class_entered), w(t, e.class_exited), function (t, n, e) { n.unobserve_entered && O(t, e) }(t, e, i), A(e.callback_enter, t, n, i), o || X(t, e, i) }(t.target, t, n, e) : function (t, n, e, i) { E(t) || (L(t, e.class_exited), function (t, n, e, i) { e.cancel_on_exit && function (t) { return p(t) === l }(t) && "IMG" === t.tagName && (J(t), function (t) { j(t, (function (t) { V(t) })), V(t) }(t), function (t) { j(t, (function (t) { G(t) })), G(t) }(t), w(t, e.class_loading), x(i, -1), m(t), A(e.callback_cancel, t, n, i)) }(t, n, e, i), A(e.callback_exit, t, n, i)) }(t.target, t, n, e) })) }, nt = function (t) { return Array.prototype.slice.call(t) }, et = function (t) { return t.container.querySelectorAll(t.elements_selector) }, it = function (t) { return function (t) { return p(t) === f }(t) }, ot = function (t, n) { return function (t) { return nt(t).filter(E) }(t || et(n)) }, rt = function (t, e) { var o = c(t); this._settings = o, this.loadingCount = 0, function (t, n) { i && !Z(t) && (n._observer = new IntersectionObserver((function (e) { tt(e, t, n) }), function (t) { return { root: t.container === document ? null : t.container, rootMargin: t.thresholds || t.threshold + "px" } }(t))) }(o, this), function (t, e) { n && window.addEventListener("online", (function () { !function (t, n) { var e; (e = et(t), nt(e).filter(it)).forEach((function (n) { w(n, t.class_error), m(n) })), n.update() }(t, e) })) }(o, this), this.update(e) }; return rt.prototype = { update: function (t) { var n, o, r = this._settings, a = ot(t, r); z(this, a.length), !e && i ? Z(r) ? function (t, n, e) { t.forEach((function (t) { -1 !== Y.indexOf(t.tagName) && function (t, n, e) { t.setAttribute("loading", "lazy"), Q(t, n, e), P(t, n), h(t, _) }(t, n, e) })), z(e, 0) }(a, r, this) : (o = a, function (t) { t.disconnect() }(n = this._observer), function (t, n) { n.forEach((function (n) { t.observe(n) })) }(n, o)) : this.loadAll(a) }, destroy: function () { this._observer && this._observer.disconnect(), et(this._settings).forEach((function (t) { delete t.llOriginalAttrs })), delete this._observer, delete this._settings, delete this.loadingCount, delete this.toLoadCount }, loadAll: function (t) { var n = this, e = this._settings; ot(t, e).forEach((function (t) { O(t, n), X(t, e, n) })) } }, rt.load = function (t, n) { var e = c(n); X(t, e) }, rt.resetStatus = function (t) { m(t) }, n && function (t, n) { if (n) if (n.length) for (var e, i = 0; e = n[i]; i += 1)s(t, e); else s(t, n) }(rt, window.lazyLoadOptions), rt }));




/*******************************************
 * FUNCIONALIDADES ANTISPAM Y RELLENO DE DATOS
 *******************************************
 */
function antispam(contenedor, cuenta, dominio) {
    $(contenedor).append("<a title=\"Email: " + cuenta + "@" + dominio + "\" href=\"mailto:" + cuenta + "@" + dominio + "\">" + cuenta + "@" + dominio + "</a>");
}
function telefonos(contenedor, telefono) {
    $(contenedor).append("<a title=\"" + telefono + "\" href=\"tel:" + telefono + "\">" + telefono + "</a>");
}
function antispam_movil(contenedor, cuenta, dominio) {
    $(contenedor).append("<a title=\"Email: " + cuenta + "@" + dominio + "\" href=\"mailto:" + cuenta + "@" + dominio + "\"><i class='fas fa-envelope'></i></a>");
}
function telefonos_movil(contenedor, telefono) {
    $(contenedor).append("<a title=\"" + telefono + "\" href=\"tel:" + telefono + "\"><i class='fas fa-phone'></i></a>");
}

function SetTelefonos(telf) {
    telf = telf.split('|');
    if (telf.length > 0) {
        var i = 0;
        telf.forEach(function (t) {
            if (t !== "" && t !== " " && t !== undefined && t !== null) {
                telefonos(".elTelefono" + i, t);
                telefonos_movil(".elTelefonoIcono" + i, t);
                i++;
            }
        });
    }
}

function SetEmails(emails, dominio) {
    emails = emails.split('|');
    if (emails.length > 0) {
        var i = 0;
        emails.forEach(function (e) {
            if (e !== "" && e !== " " && e !== undefined && e !== null) {
                antispam('.elEmail' + i, e, dominio);
                antispam_movil('.elEmailIcono' + i, e, dominio);
                i++;
            }
        });
    }
}


//FUNCIONES ABRIR CERRAR MENU MOVIL
$("#btnMenuDesplegable").click(function () {
    $(".fondoOscuro").addClass("on");
    $("#menuMovil").addClass("on");
    $("body").addClass("noScroll");
});
$(".fondoOscuro").click(function () {
    $(".fondoOscuro").removeClass("on");
    $("#menuMovil").removeClass("on");
    $("body").removeClass("noScroll");
});

$(".mn-equipos, .listadoEquipos").hover(function () {
    $(".listadoEquipos").toggleClass("on");
});

$(".mn-equipos, .listadoEquiposMovil").click(function () {
    $(".listadoEquiposMovil").toggleClass("on");
});


//FUNCION DEJAR FIJO MENU ESCRITORIO AL HACER SCROLL.
var posicionMenuEscritorio;
function ajustarPosicionMenuEscritorio() {
    if ($("header").hasClass(".contenidoCabecera")) {
        if ($("#menuEscritorio").offset().top > $(".contenidoCabecera").height()) {
            posicionMenuEscritorio = $("#menuEscritorio").offset().top;
        } else {
            posicionMenuEscritorio = $(".contenidoCabecera").height();
        }
    } else {
        posicionMenuEscritorio = $("#menuEscritorio").offset().top;
    }

    if (posicionMenuEscritorio < 50) {
        posicionMenuEscritorio = 60;
    }
}


$(window).on('scroll', function () {
    if ($(window).scrollTop() >= posicionMenuEscritorio) {
        $('#menuEscritorio').addClass('fixed-top');
    } else {
        $('#menuEscritorio').removeClass('fixed-top');
    }
});
$(window).resize(function () {
    ajustarPosicionMenuEscritorio();
    if ($(window).scrollTop() >= posicionMenuEscritorio) {
        $('#menuEscritorio').addClass('fixed-top');
    } else {
        $('#menuEscritorio').removeClass('fixed-top');
    }
});


/*
 * Ocultar/Mostrar menu de movil al hacer scroll.
 */
function mostrarocultar_movil() {
    var posicionScroll = 0;
    $(window).on('scroll', function () {
        if ($("#actionBarMovil")) {
            if (posicionScroll < $(window).scrollTop() && $(window).scrollTop() > 60) {
                posicionScroll = $(window).scrollTop();
                $('#actionBarMovil').addClass('ocultarActionBar');
            } else {
                $('#actionBarMovil').removeClass('ocultarActionBar');
                posicionScroll = $(window).scrollTop();
            }
        } else {
            console.log('Menu Movil no encontrado.');
        }
    });
}


function cargarScript() {
    /* Load CSS*/
    var loadDeferredStyles = function () {
        var addStylesNode = document.getElementById("cargarCSS");
        var replacement = document.createElement("div");
        replacement.innerHTML = addStylesNode.textContent;
        document.body.appendChild(replacement)
        addStylesNode.parentElement.removeChild(addStylesNode);
    };
    var raf = window.requestAnimationFrame || window.mozRequestAnimationFrame ||
        window.webkitRequestAnimationFrame || window.msRequestAnimationFrame;
    if (raf) raf(function () { window.setTimeout(loadDeferredStyles, 0); });
    else window.addEventListener('load', loadDeferredStyles);
}

var lazyLazy = null;

function control_imagenes() {
    lazyLazy = new LazyLoad({
        elements_selector: ".lazy"
    });
}

$(function () {
    ajustarPosicionMenuEscritorio();
    $(".contenedorMenuEscritorio").height($("#menuEscritorio").height());

    $(".requerido").attr("required", "required");
});

function prepararBotonVolverArriba() {
    var btnVolverArriba = $("#btn-volver-arriba");
    var scrollThreshold = 1200; // Umbral de scroll en píxeles

    $(window).on('scroll', function () {
        // Si el scroll supera el umbral, muestra el botón. De lo contrario, lo oculta.
        if ($(this).scrollTop() > scrollThreshold) {
            btnVolverArriba.fadeIn(1000);
        } else {
            btnVolverArriba.fadeOut(1000);
        }
    });

    btnVolverArriba.on('click', function () {
        // Hace un scroll animado hasta la parte superior de la página
        $('html, body').animate({ scrollTop: 0 }, 'slow');
    });
}

function ObtenerTamanoImgUrl(imageUrl) {
    return new Promise((resolve, reject) => {
        // 1. Crear un objeto Image en memoria.
        const img = new Image();

        // 2. Manejar la carga exitosa de la imagen
        img.onload = function () {
            const width = img.naturalWidth;
            const height = img.naturalHeight;

            // 3. Crear/Actualizar la meta etiqueta og:image:width
            updateMetaTag('og:image:width', width.toString());

            // 4. Crear/Actualizar la meta etiqueta og:image:height
            updateMetaTag('og:image:height', height.toString());

            resolve({ width, height });
        };

        // 5. Manejar errores de carga (por ejemplo, URL inválida o imagen corrupta)
        img.onerror = function () {
            reject(`Error al cargar la imagen desde la URL: ${imageUrl}`);
        };

        // 6. Iniciar la carga de la imagen
        img.src = imageUrl;
    });
};

function updateMetaTag(propertyName, content) {
    // Buscar una etiqueta existente con el mismo atributo 'property'
    let tag = document.querySelector(`meta[property='${propertyName}']`);

    if (!tag) {
        // Si no existe, crear una nueva
        tag = document.createElement('meta');
        tag.setAttribute('property', propertyName);
        document.head.appendChild(tag);
    }

    // Actualizar el valor del contenido
    tag.setAttribute('content', content);
}