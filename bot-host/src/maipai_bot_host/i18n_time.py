# ruff: noqa: E501
"""Page words and plain sentences for the shared Time page (time_page.py, settings_ui/p_time.py). English and Spanish are written; the other languages read
English until a speaker writes them. Every page key starts with ``settings.ui.tm.``; ``say`` gives the server-side sentences."""

from __future__ import annotations

EN: dict[str, str] = {
    "tm.bad": "That is not a server name or address. Use a name like time.example.com or an address like 192.0.2.10.",
    "tm.empty": "Type a server name or address, or choose one from the list.",
    "tm.too_long": "That server name is too long. Use 63 characters or fewer, or pick a shorter name.",
    "tm.host": "This computer sets the time. Nothing outside your home is contacted.",
    "tm.test_host": "This computer sets the time, so there is nothing to test. Nothing outside your home is contacted.",
    "tm.test_ahead": "This computer is {ms} ms ahead of {server}.",
    "tm.test_behind": "This computer is {ms} ms behind {server}.",
    "tm.test_same": "This computer matches {server} to the millisecond.",
    "tm.test_no_answer": "No answer from that server in 3 seconds. Check the name.",
    "tm.test_not_found": "That name was not found. Check the spelling, or try an address.",
    "tm.test_bad_reply": "That server answered with something that is not the time. Pick another server.",
    "tm.test_busy": "A test is already running. Wait a few seconds, then press Test again.",
    "tm.seam_failed": "The robot's time settings could not be read. Try again in a moment, or restart the host.",
    "tm.not_saved": "The robot could not save that change. Try again, and if it still fails, restart the robot.",
    "tm.bad_zone": "That time zone is not in the list. Pick one from the list and try again.",
    "tm.still_checking": "The last test is still checking. Try again in a moment.",
    "tm.bad_unit": "That robot is not paired with this computer. Pick a robot from the list and try again.",
    "tm.bad_body": "That request had something the Time page does not take. Reload the page and try again.",
    "tm.unsupported": "This robot's clock is not set from this page.",
    "tm.privacy_public": "Choosing a public server means the robot or this computer contacts it.",
    "tm.privacy_default": "The default contacts nothing outside your home.",
    "tm.title": "Time",
    "tm.zone": "Time zone",
    "tm.source": "Time source",
    "tm.this_computer": "This computer",
    "tm.default": "Default",
    "tm.own": "My own server",
    "tm.address": "Server address",
    "tm.test": "Test the server",
}

ES: dict[str, str] = {
    "tm.bad": "Eso no es un nombre ni una dirección de servidor. Usa un nombre como time.example.com o una dirección como 192.0.2.10.",
    "tm.empty": "Escribe el nombre o la dirección de un servidor, o elige uno de la lista.",
    "tm.too_long": "Ese nombre de servidor es demasiado largo. Usa 63 caracteres o menos, o elige un nombre más corto.",
    "tm.host": "Este ordenador pone la hora. No se contacta nada fuera de tu casa.",
    "tm.test_host": "Este ordenador pone la hora, así que no hay nada que probar. No se contacta nada fuera de tu casa.",
    "tm.test_ahead": "Este ordenador va {ms} ms adelantado respecto a {server}.",
    "tm.test_behind": "Este ordenador va {ms} ms atrasado respecto a {server}.",
    "tm.test_same": "Este ordenador coincide con {server} al milisegundo.",
    "tm.test_no_answer": "Ese servidor no contestó en 3 segundos. Revisa el nombre.",
    "tm.test_not_found": "No se encontró ese nombre. Revisa la ortografía o prueba con una dirección.",
    "tm.test_bad_reply": "Ese servidor respondió algo que no es la hora. Elige otro servidor.",
    "tm.test_busy": "Ya hay una prueba en marcha. Espera unos segundos y vuelve a pulsar Probar.",
    "tm.seam_failed": "No se pudieron leer los ajustes de hora del robot. Inténtalo en un momento o reinicia el host.",
    "tm.not_saved": "El robot no pudo guardar ese cambio. Inténtalo de nuevo y, si falla, reinicia el robot.",
    "tm.bad_zone": "Esa zona horaria no está en la lista. Elige una de la lista e inténtalo de nuevo.",
    "tm.still_checking": "La prueba anterior sigue en curso. Inténtalo en un momento.",
    "tm.bad_unit": "Ese robot no está vinculado a este ordenador. Elige un robot de la lista e inténtalo de nuevo.",
    "tm.bad_body": "Esa petición traía algo que la página de hora no admite. Recarga la página e inténtalo de nuevo.",
    "tm.unsupported": "El reloj de este robot no se ajusta desde esta página.",
    "tm.privacy_public": "Elegir un servidor público significa que el robot o este ordenador lo contacta.",
    "tm.privacy_default": "La opción predeterminada no contacta nada fuera de tu casa.",
    "tm.title": "Hora",
    "tm.zone": "Zona horaria",
    "tm.source": "Fuente de la hora",
    "tm.this_computer": "Este ordenador",
    "tm.default": "Predeterminado",
    "tm.own": "Mi propio servidor",
    "tm.address": "Dirección del servidor",
    "tm.test": "Probar el servidor",
}

CATALOGS: dict[str, dict[str, str]] = {code: {f"settings.ui.{k}": v for k, v in (ES if code == "es" else EN).items()} for code in ("en", "es", "fr", "de", "pt", "it")}


def say(lang: str | None, key: str, **values: object) -> str:
    """One sentence in the person's language (English when it is not written yet)."""
    table = ES if str(lang or "en").lower().startswith("es") else EN
    return (table.get(key) or EN[key]).format(**values)
