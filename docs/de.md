# Microsoft Family Safety

Windows- und Xbox-Bildschirmzeit Ihrer Kinder, gelesen aus Microsoft Family Safety (Cloud).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Microsoft Family Safety** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

Microsoft bietet keine offizielle Family-Safety-API. Die Integration meldet sich daher wie die mobile Family-Safety-App an, mit einem OAuth-**Refresh-Token** des **Eltern**-Microsoft-Kontos (das die Familiengruppe unter https://account.microsoft.com/family verwaltet).

1. Melden Sie sich über die Anmeldeseite der Microsoft-App beim Elternkonto an und behalten Sie den `code` der Weiterleitungsadresse.
2. Tauschen Sie ihn gegen ein Refresh-Token (die Community-Bibliothek `pyfamilysafety`, die von der Home-Assistant-Integration genutzt wird, dokumentiert das Verfahren).
3. Fügen Sie das Token im Feld **Refresh-Token** ein, speichern Sie und klicken Sie auf **Verbindung testen**.

Microsoft erneuert das Token bei jedem Lesen: Die Integration speichert das neue in ihrem privaten Volume `/data`. Lehnt Microsoft es ab (Passwort geändert, Token lange ungenutzt), erzeugen Sie ein neues. Weitere Einstellungen: **Aktualisierungsintervall** (mindestens 60 s) und **Schwelle für wenig Zeit** (verbleibende Minuten, unter denen der Auslöser „Bildschirmzeit wird knapp“ ausgelöst wird).

## Verwendung

Starten Sie in Gladys eine Gerätesuche: Pro Kind erscheint ein Gerät mit zwei schreibgeschützten Werten in Minuten: **Bildschirmzeit heute** und **Verbleibende Bildschirmzeit heute** (nur bei gesetztem Tageslimit). Der Verlauf wird gespeichert, sodass Sie ihn als Diagramm anzeigen können.

## Szenen und Dashboards

**Auslöser**

- _Bildschirmzeit-Limit erreicht_: Ein Kind hat die gesamte Tageszeit verbraucht (Variablen: Name, genutzte Minuten).
- _Bildschirmzeit wird knapp_: Weniger Zeit als die konfigurierte Schwelle bleibt (Variable: verbleibende Minuten).

Beide lösen einmal pro Übergang aus und lassen sich nach Kind filtern. Beim ersten Lesen nach einem Start wird nichts ausgelöst.

**Aktionen**

- _Bildschirmzeit aktualisieren_: liest die Cloud sofort (Ausgabe: gefundene Kinder).
- _Bildschirmzeit eines Kindes lesen_: Ausgaben: genutzte Minuten, verbleibende Minuten (-1 ohne Limit) und ob ein Limit gesetzt ist.

**Widget** _Bildschirmzeit_: genutzte Zeit jedes Kindes (grün, orange bei wenig Zeit, rot beim Limit) und ein Aktualisierungsknopf.

## Einschränkungen

Vorerst nur lesend: Die Integration sperrt keine Geräte und ändert keine Zeitkontingente. Sie nutzt inoffizielle Schnittstellen, die Microsoft ändern kann.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-microsoft-family-safety/issues).
