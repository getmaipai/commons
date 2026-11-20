# ruff: noqa: E501
"""Words of the dependency locks (lane locks): the gray lock rows that say what a control needs and the button that fixes it. The messages are the one table ``DEPS`` in settings_ui_wizard.py, the English sentence is the key, like i18n_welcome.

The tier 1 drafts are in i18n_tier1/<code>_locks.json. Kept in its own file so the lanes never edit the same word table. Placement: host."""

from __future__ import annotations

KEYS = [
    "How to turn it on",
    "In robot.toml, set enabled = true under [packages.{name}]. Then restart the host.",
    "Install a pack, style or game",
    "Make a wake word",
    "Needs Wi-Fi joined on the robot.",
    "Needs a brain chosen.",
    "Needs a firmware update with a time source.",
    "Needs a firmware update with the style reader.",
    "Needs a trained wake model.",
    "Needs the interpreter package switched on.",
    "Needs the language coach package switched on.",
    "Needs the robot adopted. Plug it in with the USB cable.",
    "Needs the wake word package switched on.",
    "Show me how",
    "Use a face style",
]

_ES = [
    "Cómo activarlo",
    "En robot.toml, pon enabled = true en [packages.{name}]. Luego reinicia el host.",
    "Instalar un pack, estilo o juego",
    "Crear una palabra de llamada",
    "Necesita el Wi-Fi conectado en el robot.",
    "Necesita que elijas un cerebro.",
    "Necesita una actualización del firmware con fuente de hora.",
    "Necesita una actualización del firmware con el lector de estilos.",
    "Necesita un modelo de palabra de llamada entrenado.",
    "Necesita el paquete del intérprete activado.",
    "Necesita el paquete del entrenador de idiomas activado.",
    "Necesita el robot adoptado. Conéctalo con el cable USB.",
    "Necesita el paquete de la palabra de llamada activado.",
    "Muéstrame cómo",
    "Usar un estilo de cara",
]

_FR = [
    "Comment l'activer",
    "Dans robot.toml, mettez enabled = true sous [packages.{name}]. Puis redémarrez l'hôte.",
    "Installer un pack, un style ou un jeu",
    "Créer un mot d'appel",
    "Nécessite le Wi-Fi connecté sur le robot.",
    "Nécessite qu'un cerveau soit choisi.",
    "Nécessite une mise à jour du firmware avec une source de l'heure.",
    "Nécessite une mise à jour du firmware avec le lecteur de styles.",
    "Nécessite un modèle de mot d'appel entraîné.",
    "Nécessite le paquet interprète activé.",
    "Nécessite le paquet coach de langues activé.",
    "Nécessite le robot adopté. Branchez-le avec le câble USB.",
    "Nécessite le paquet du mot d'appel activé.",
    "Montrez-moi comment",
    "Utiliser un style de visage",
]

_DE = [
    "So schaltest du es ein",
    "Setze in robot.toml enabled = true unter [packages.{name}]. Starte dann den Host neu.",
    "Ein Pack, einen Stil oder ein Spiel installieren",
    "Ein Weckwort erstellen",
    "Braucht ein verbundenes WLAN am Roboter.",
    "Braucht ein gewähltes Gehirn.",
    "Braucht ein Firmware-Update mit Zeitquelle.",
    "Braucht ein Firmware-Update mit dem Stil-Leser.",
    "Braucht ein trainiertes Weckwort-Modell.",
    "Braucht das eingeschaltete Dolmetscher-Paket.",
    "Braucht das eingeschaltete Sprachtrainer-Paket.",
    "Braucht den übernommenen Roboter. Schließe ihn mit dem USB-Kabel an.",
    "Braucht das eingeschaltete Weckwort-Paket.",
    "Zeig mir wie",
    "Einen Gesichtsstil verwenden",
]

_PT = [
    "Como ativar",
    "Em robot.toml, coloque enabled = true em [packages.{name}]. Depois reinicie o host.",
    "Instalar um pacote, estilo ou jogo",
    "Criar uma palavra de chamada",
    "Precisa do Wi-Fi conectado no robô.",
    "Precisa de um cérebro escolhido.",
    "Precisa de uma atualização de firmware com fonte de hora.",
    "Precisa de uma atualização de firmware com o leitor de estilos.",
    "Precisa de um modelo de palavra de chamada treinado.",
    "Precisa do pacote do intérprete ativado.",
    "Precisa do pacote do treinador de idiomas ativado.",
    "Precisa do robô adotado. Conecte-o com o cabo USB.",
    "Precisa do pacote da palavra de chamada ativado.",
    "Mostre como",
    "Usar um estilo de rosto",
]

_IT = [
    "Come attivarlo",
    "In robot.toml, imposta enabled = true sotto [packages.{name}]. Poi riavvia l'host.",
    "Installare un pack, uno stile o un gioco",
    "Crea una parola di richiamo",
    "Serve il Wi-Fi collegato sul robot.",
    "Serve un cervello scelto.",
    "Serve un aggiornamento del firmware con una fonte dell'ora.",
    "Serve un aggiornamento del firmware con il lettore di stili.",
    "Serve un modello di parola di richiamo addestrato.",
    "Serve il pacchetto interprete attivato.",
    "Serve il pacchetto allenatore di lingue attivato.",
    "Serve il robot adottato. Collegalo con il cavo USB.",
    "Serve il pacchetto della parola di richiamo attivato.",
    "Mostrami come",
    "Usa uno stile del viso",
]

EN = {k: k for k in KEYS}
CATALOGS: dict[str, dict[str, str]] = {"en": EN}
for _code, _words in (("es", _ES), ("fr", _FR), ("de", _DE), ("pt", _PT), ("it", _IT)):
    CATALOGS[_code] = dict(zip(KEYS, _words, strict=True))
