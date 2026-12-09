# Microsoft Family Safety

Tiempo de pantalla de Windows y Xbox de sus hijos, leído desde Microsoft Family Safety (nube).

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Microsoft Family Safety** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque: la integración aparece en la lista.

## Configuración

Microsoft no ofrece una API oficial de Family Safety, así que la integración se conecta como la aplicación móvil Family Safety, con un **token de actualización** OAuth de la cuenta Microsoft del **padre o madre** (la que gestiona el grupo familiar en https://account.microsoft.com/family).

1. Inicie sesión en la cuenta parental con la página de acceso de la aplicación móvil de Microsoft y conserve el `code` de la dirección de redirección.
2. Cámbielo por un token de actualización (la biblioteca comunitaria `pyfamilysafety`, usada por la integración de Home Assistant, documenta el procedimiento).
3. Pegue el token en el campo **Token de actualización**, guarde y haga clic en **Probar la conexión**.

Microsoft renueva el token en cada lectura: la integración guarda el nuevo en su volumen privado `/data`. Si Microsoft lo rechaza (contraseña cambiada, token sin usar mucho tiempo), genere uno nuevo. Otros ajustes: **Intervalo de actualización** (mínimo 60 s) y **Umbral de poco tiempo** (minutos restantes por debajo de los cuales se activa el disparador «Tiempo de pantalla casi agotado»).

## Uso

Inicie una búsqueda de dispositivos en Gladys: aparece un dispositivo por niño, con dos valores de solo lectura en minutos: **Tiempo de pantalla hoy** y **Tiempo de pantalla restante hoy** (solo si hay un límite diario). Se guarda el historial, así que puede graficarlo.

## Escenas y paneles

**Disparadores**

- _Límite de tiempo de pantalla alcanzado_: un niño ha agotado el tiempo del día (variables: nombre, minutos usados).
- _Tiempo de pantalla casi agotado_: queda menos tiempo que el umbral configurado (variable: minutos restantes).

Se activan una vez por transición y se filtran por niño. No se emite nada en la primera lectura tras un arranque.

**Acciones**

- _Actualizar el tiempo de pantalla_: lee la nube ahora (salida: niños encontrados).
- _Leer el tiempo de pantalla de un niño_: salidas: minutos usados, minutos restantes (-1 sin límite) y si hay un límite.

**Widget** _Tiempo de pantalla_: tiempo usado por cada niño (verde, naranja si queda poco, rojo en el límite) y un botón de actualización.

## Límites

Solo lectura por ahora: la integración no bloquea dispositivos ni cambia los permisos. Usa puntos de acceso no oficiales que Microsoft puede cambiar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-microsoft-family-safety/issues).
