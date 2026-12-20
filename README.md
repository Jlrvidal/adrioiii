# Seguimiento de Obra Adrio III

Calendario público de las cuatro plantas de viviendas y los dos sótanos de Adrio III. El cambio de escenario es local. Las fechas son estimaciones mensuales. Una fase completada representa un hito confirmado por el administrador. El recuento de fases no mide el porcentaje de obra ejecutada.


## Portal para residentes

El portal distingue el calendario inicial, una copia de la última publicación, los borradores de administración y los datos recién leídos. El calendario abre en el escenario realista y permite consultar el optimista o comparar ambos. La previsión mide tiempo y los hitos cuentan confirmaciones. El modelo conserva la precisión mensual del calendario de origen. Las observaciones del diario tienen precisión diaria.

### Versión 4.8

La portada abre en la fase prevista para hoy según el calendario realista. Muestra su periodo, qué se hace en esa fase y qué otros trabajos coinciden. Al pulsar el título se abre la ficha. Las flechas saltan entre fases y la barra cambia de mes. **Hoy** recupera el seguimiento automático. Al pulsar **Ver fotos**, el título pasa a ser la fecha de la imagen y abre el día en el álbum.

En móvil, la barra inferior da acceso a **Inicio**, **Calendario**, **Vista 3D**, **Fotos** y **Diario**. **Vista 3D** abre el exterior terminado. Para inspeccionar la etapa que se está simulando, pulsa **Explorar edificio** en la portada. La lupa sigue en la cabecera. **Menú** reúne Mi vivienda, la guía, los avisos, el tema y el acceso de administración.

El botón **Guía** abre la explicación de la sección actual. El selector permite pasar a otros temas sin perder la vista. Cierra con la × o con Esc. Las indicaciones de administración aparecen cuando el panel está disponible.

**Activación desde 4.7**. Publica los archivos estáticos y la caché 4.8.0. No hay migraciones, cambios de permisos ni nuevas preferencias guardadas.

### Versión 4.7

Abre **Fotos → Fotos en 3D** para ir a la zona con la captura más reciente entre las fotos ubicadas. Desde **Explorar edificio → Exterior 3D → Fotos de obra**, la vista inicial parte de la fachada, patio o sección que estés viendo. También puedes ir de **Mapa → Ver en 3D** y volver con **Mapa** conservando la zona.

Toca una cámara en la maqueta o abre el selector para cambiar de zona. Las cifras cuentan las fotos publicadas de cada zona. Los marcadores se mueven con el giro y el zoom. Los que quedan fuera de vista o se superponen siguen disponibles en la lista. La vista ligera permite recorrer las mismas fotos con el selector. Las referencias a los portales se sitúan en los núcleos de cubierta. Los dos sótanos comparten las fotos de garajes. Los puntos son orientativos y no indican la posición exacta del fotógrafo.

Las flechas y el deslizador recorren las capturas de la zona. Pulsa la imagen para ampliarla. Con al menos dos días de captura en esa zona, **Antes y después** y **Evolución** usan una foto por día en orden cronológico, con prioridad para la primera plaza ocupada. La simulación 3D y la fecha real de las fotos son independientes.

El álbum da prioridad a la zona asignada por el administrador. A falta de esta, se utilizan las perspectivas de fachada principal, posterior, lateral o garajes. **Sin ubicar** reúne el resto sin inventar marcadores. Para clasificar una foto publicada, el administrador puede editar **Zona y comentario público** en el visor. No hace falta volver a subirla.

La versión 4.7.0 reutiliza el índice público y las miniaturas del álbum. No requiere SQL, servicios nuevos ni permisos adicionales. La caché estática incluye el módulo de la maqueta y excluye las fotos y respuestas de Supabase.

### Versión 4.6.1

En **Exterior 3D → Trasera** y **Lateral** puedes ver cómo continúan las terrazas, las barandillas de vidrio y el ladrillo alrededor del patio. Los huecos posteriores se han estimado adaptando los módulos de las fachadas de calle y plaza a cada tramo del perímetro.

En **Sección** se distinguen los forjados, la escalera, las estancias y los garajes. El mobiliario y los vehículos sirven como referencia de escala. La distribución es ilustrativa. El corte conserva los accesos a los mapas de los dos sótanos.

Actualización de interfaz y caché 4.6.1 sin cambios en Supabase.

### Versión 4.6

En **Explorador del edificio → Exterior 3D**, arrastra en horizontal para girar 360° y en vertical para cambiar la altura. Con el zoom ampliado, arrastra para desplazarte. **Esquina** muestra el único frente de calle y la puerta de dos hojas del garaje, a la derecha de la planta baja. **Plaza** muestra el lateral peatonal y **Patio** permite ver el interior del conjunto. La posición del acceso se ha cotejado con Z00P00. En **Mapa → Baja → Garaje** puedes consultar las fotos de los garajes.

**Sección** corta el ala principal y permite saltar al mapa de cada sótano. El −1 es orientativo. El esquema del −2 se basa en Z00PS2. La maqueta simplifica los acabados, la vegetación, el mobiliario de la plaza, los pilares y la piscina. Los PDF privados no se publican.

**Reproducir construcción** recorre ocho estados desde la cimentación hasta el edificio terminado. Puedes pausar y mover los controles de construcción y luz. Es una simulación independiente del calendario realista de portada. La luz no estima el soleamiento real de una vivienda. En **Mi vivienda**, localizar una planta acerca la vista a la zona seleccionada.

La vista 3D se activa al abrir el exterior en dispositivos compatibles. Puedes elegir **Vista ligera** o probar **Activar 3D** en equipos con ahorro de datos o recursos limitados. Si falta WebGL 2 queda disponible la vista ligera. Las transiciones respetan la preferencia de movimiento reducido.

La actualización de la interfaz y la caché 4.6.0 no requiere cambios en Supabase.

### Versión 4.5

En **Fotos → Antes y después**, elige una zona y desliza la línea para comparar la primera fecha con la última. **Ampliar comparación** conserva la posición del separador y permite cambiar ambas fechas. **Reproducir serie** abre la secuencia en orden cronológico. Puedes acotar el intervalo, cambiar la velocidad de 0,5× a 8×, pausar, arrastrar la barra o elegir una miniatura. Cada imagen muestra la fase que el calendario realista publicado prevé para esa fecha. La previsión del edificio no certifica el estado de la obra.

Las series se generan en el navegador cuando existen fotos de al menos dos días distintos. La zona que el administrador haya indicado en el mapa tiene prioridad sobre la perspectiva. Si hay varias fotos del mismo día y zona, la serie usa la primera plaza disponible de ese día. Todas siguen en el álbum. Si el archivo tiene varias fechas pero aún no hay una serie clasificada, aparece **Vistas variadas**. Los encuadres pueden diferir. El administrador puede clasificar las fotos en **Foto → Perspectiva de la foto** o **Zona y comentario público**. Los controles generales del visor permiten seguir consultando todo el archivo.

**Mi vivienda** da acceso a **Antes y después** y **Reproducir evolución** cuando hay al menos dos fechas asignadas a ese portal. Al bloquear la ficha se cierra la vista personal.

**Repetir este encuadre** parte de la última foto de la serie. También puedes abrir **Hacer foto con guía de encuadre** junto al envío y elegir otra referencia pública. Concede acceso solo al pulsar **Activar cámara**. Ajusta la opacidad, alinea el edificio y pulsa **Hacer foto**. Revisa la captura y elige **Repetir** o **Usar esta foto**. El vídeo se procesa localmente, sin audio, y se detiene al capturar, salir del asistente u ocultar la pestaña. La cuadrícula y la guía quedan fuera del JPEG. El permiso requiere un navegador compatible y HTTPS o localhost. Si no está disponible, utiliza el selector de archivos habitual.

La captura se prepara en el formulario. Solo el botón de envío o publicación la sube. Se mantienen la compresión, la retirada de metadatos, la revisión de visitantes y los límites existentes. La referencia elegida no transmite una etiqueta ni datos de la ficha. Para incluir una foto nueva en la serie correspondiente, el administrador debe asignarle zona o perspectiva una vez publicada.

**Activación**. Despliega la interfaz y la caché 4.5.0. No hay migraciones, cambios de permisos en Supabase ni servicios de imagen externos.

### Versión 4.4

En portada, abre **Mi vivienda → Configurar**. El portal y la planta bastan para empezar. Puedes añadir puerta, dormitorios, superficie útil, garaje y trastero. La ficha muestra la fase y entrega estimadas del plan realista del edificio. Si cambia la entrega respecto a la publicación disponible al abrir la página, muestra también la anterior. Las fotos nuevas se cuentan por fecha de publicación desde la visita anterior registrada en el navegador. Los comentarios se seleccionan por menciones al portal, notas de fotos y entradas relacionadas del diario. Con dos fotos de la zona se activa **Evolución**.

**Localizar en 3D** destaca en ámbar la posición aproximada de cuatro viviendas documentadas. En el portal 1 se identifican el bajo B y el 2.º C. En el portal 2 se identifican el bajo A y el ático B. Para otras puertas se indican únicamente la planta y el núcleo de acceso. Los botones de garaje y trastero abren el sótano elegido. La numeración introducida es una referencia personal. El −1 sigue siendo orientativo y las fotos de ambos sótanos siguen agrupadas. Los PDF y las distribuciones interiores permanecen fuera del sitio.

**Privacidad**. La ficha es temporal por defecto. Se descarta al cerrar la ficha, recargar, ocultar la pestaña o tras diez minutos de inactividad. Al activar **Guardar la ficha cifrada en este dispositivo**, se guarda una copia cifrada en el almacenamiento local de ese navegador. La copia queda bloqueada al salir de la vista de la pestaña o por inactividad. Usa una frase larga y exclusiva de al menos 14 caracteres. No hay recuperación ni sincronización. **Borrar ficha** funciona también con la ficha bloqueada. El borrado de datos del sitio puede eliminar la copia.

No se envía la ficha a Supabase ni se incluye en enlaces, avisos, informes, exportaciones, copias o caché de la aplicación. Abrir fotos puede solicitar las imágenes públicas correspondientes. La selección manual de **Mi portal** en el explorador general de la V4.3 sigue siendo independiente. La ficha no escribe ese ajuste. En equipos compartidos usa el modo temporal y cierra la ficha antes de dejar el equipo. El cifrado protege la copia en reposo. Una sesión desbloqueada, extensiones con acceso al sitio o un dispositivo comprometido pueden exponer datos.

**Activación**. Despliega la interfaz y caché 4.4.0. No hay pasos de Supabase.

### Versión 4.3

Abre **Explorar edificio → Plantas**. La maqueta separa los dos sótanos, la planta baja, la primera, la segunda, el ático y la cubierta. Toca una planta o su etiqueta para retirar las superiores. Pulsa **Ver todas**, **Juntar plantas** o **Separar plantas** para volver al conjunto. Puedes girar, ampliar y desplazar la vista. Con el foco sobre la maqueta, las flechas verticales cambian de planta y las horizontales giran el edificio. El ajuste de movimiento reducido del dispositivo evita la animación.

**Mi portal** sitúa el núcleo de acceso en la planta elegida. En la vista completa se indica su posición aproximada en los siete niveles. El botón del portal abre las fotos públicas asignadas a esa zona en el mapa. El portal elegido se recuerda en el navegador mediante `adrio:portal`. Vuelve a pulsar el mismo portal para quitarlo. Si el almacenamiento local está bloqueado, se mantiene durante la sesión de la página.

La planta baja y el sótano −2 reutilizan los esquemas del mapa. El −1 y las plantas superiores son orientativos. La maqueta no delimita las viviendas ni certifica el estado de las obras. La portada sigue el calendario realista y conserva su fecha al explorar las plantas.

**Activación**. Despliega los archivos estáticos con la caché 4.3.0, incluido `src/floors.js`. Sin cambios en Supabase ni nuevos PDF públicos.

### Versión 4.2.2

La sección 3D distingue el garaje −1 en ámbar y el −2 en azul. Las cotas discontinuas señalan niveles previstos durante la excavación. La simulación representa primero el forjado del −2 y después el del −1 dentro de la misma fase de calendario. No certifica el avance real de cada planta.

En **Explorar edificio → Por fases → Garajes** (segundo icono en móvil) la sección se amplía en vertical. Pulsa una planta, su cota o su botón para ir al mapa correspondiente. En **Capas** puedes ocultar o aislar los garajes. El exterior y la vista aérea mantienen la perspectiva desde la calle y la cubierta. El dibujo del −1 sigue siendo orientativo.

### Versión 4.2.1

**Explorar edificio → Mapa** permite cambiar entre el conjunto, la planta baja y los dos niveles de garaje. El esquema de planta baja (Z00P00) permite seleccionar los tres portales y el patio. Destaca el bajo B del portal 1 (V2D.01) y el bajo A del portal 2 (V2D.03).

El plano Z00PS2 corresponde exclusivamente al segundo sótano (−2). Para el primero (−1) se muestra una sección orientativa hasta disponer de su planta. Ambos niveles comparten el filtro de fotos de garajes porque las fotografías carecen de nivel asignado. No se requiere SQL adicional. Los esquemas son orientativos.

### Versión 4.2

En **Edificio → Mapa** o desde el álbum, selecciona un marcador para ver las fotos de los tres portales, el patio, la cubierta con piscina, las tres fachadas o los garajes. Puedes consultar la entrada del diario vinculada a cada foto, cambiar el orden, reproducir la evolución y comparar dos fechas de la zona. La grúa azul queda en el centro del patio durante las fases de obra correspondientes.

**Planos de la promoción** enlaza los dos PDF verificados en la [ficha de Aelca](https://www.aelca.es/es/proyectos/adrio-sevilla-iii/), el 2.º C del portal 1 y el ático B del portal 2. Sus croquis sitúan los tres portales. La vista es orientativa y el marcador de garajes agrupa los dos sótanos.

**Activación desde 4.1**

1. Guarda una copia de la base de datos, incluidos los esquemas `public` y `adrio_private`. Con 008 instalada, ejecuta [009_photo_zones.sql](migrations/009_photo_zones.sql) completo una sola vez en **SQL Editor → New query** como `postgres`. Conserva el UID actual.
2. Comprueba que `select public.adrio_album_manifest()->>'zones' as zonas_activas;` devuelve `true`. La versión del contrato del álbum sigue en 8.
3. Recarga la web con la caché 4.2.0 e inicia sesión como administrador. Abre una foto publicada, despliega **Zona y comentario público**, selecciona una zona y pulsa **Guardar en el mapa**. El comentario opcional admite hasta 280 caracteres y se muestra a todos los visitantes.

El mapa también funciona con 008. Las perspectivas frontal, lateral, posterior y de garajes se agrupan automáticamente. Las demás fotos se muestran en **Sin ubicar**. Con 009 la zona asignada por el administrador tiene prioridad sobre la perspectiva. Las fotos pendientes siguen fuera del mapa.

### Versión 4.1

La portada reúne la fase, el mes y la reproducción en una franja bajo el edificio. Al entrar sigue el calendario realista de hoy en Madrid. Pulsa **Ver terminado** para ver la fachada o **Hoy** para recuperar el seguimiento. La silueta de Sevilla es una ilustración decorativa. El tema claro y el oscuro cambian el paisaje y se respeta la preferencia del dispositivo de reducir el movimiento.

En móvil, la barra inferior incluye **Inicio**, **Calendario**, **Edificio**, **Fotos** y **Diario**. La sección visible queda marcada. **Edificio** abre el explorador desde cualquier sección. Al cerrarlo vuelves al punto de lectura. El icono de círculo bicolor en la cabecera permite elegir el tema.

La V4.1 se activa con el despliegue de los archivos estáticos y la caché 4.1.0. No requiere cambios en Supabase.

### Versión 4.0.1

La geometría se basa en los esquemas de situación de las viviendas V4D.06 y V3D.16 y en la perspectiva de esquina de [Adrio Sevilla III de Aelca](https://www.aelca.es/es/proyectos/adrio-sevilla-iii/). **Explorar edificio → Aérea** identifica los tres portales y el patio. La vista **Exterior 3D** reproduce los huecos, paños de terracota y terrazas del frente de calle y el lateral que da a la plaza.

El modelo es una aproximación visual. El contorno de viviendas se ha trazado en coordenadas relativas. Las alturas, la estructura, las fachadas interiores, los sótanos y la posición de la piscina son orientativos. No sirve para medir ni para determinar el avance real de la obra.

Para actualizar desde 4.0, despliega los estáticos con la caché 4.0.1, incluido `src/site.js`. No se requieren cambios en Supabase.

### Versión 4.0

Pulsa **Explorar edificio** en la portada. El explorador ocupa la ventana completa y conserva la fecha y el ángulo de partida. La reproducción se pausa. Cierra con la × o con Esc para volver a la portada sin cambiarla.

- **Por fases** abre la simulación del calendario realista en la fecha que estabas viendo. Elige una de las siete fases para ver el modelo construido hasta esa etapa. **Ir a hoy** recupera la previsión de hoy en Madrid, incluidas las fases simultáneas. Las fechas proceden del calendario público. Solo un periodo confirmado acredita un hito.
- **Capas** permite mostrar y ocultar partes del modelo con el icono del ojo. Pulsa una capa para resaltarla, **Aislar esta capa** para verla sola y **Mostrar todas** para recuperar el conjunto. Queda al menos una visible.
- **Exterior** muestra la simulación terminada a nivel de calle. Toca una parte del dibujo para consultar su fase y sus fotos.
- Arrastra para girar. Con **+** y **−** o dos dedos puedes ampliar hasta el 250 %. Con la imagen ampliada, arrastra para desplazarla. El porcentaje restablece la vista. Con el foco sobre el dibujo puedes usar las flechas izquierda y derecha, +, − e Inicio.
- **Fotos de la fase** muestra hasta tres miniaturas públicas recientes. «Asignada» significa que el administrador eligió la fase. «Por fecha» usa el mes de captura y la planificación realista. Una toma sin etiqueta puede coincidir con varias fases solapadas. Pulsa una miniatura para recorrer las fotos relacionadas sin perder el modelo. **Ver álbum** abre la colección filtrada por fase.

**Activación desde 3.9.** Despliega los archivos estáticos y la caché 4.0.0. No hay migraciones, permisos, secretos ni operaciones manuales en Supabase.

### Versión 3.9

- **Portada.** Al entrar se dibuja un croquis y aparece la fase de hoy en Madrid según la planificación realista publicada. La transición no añade espera a la consulta. Si la red tarda, el portal usa la copia disponible o indica que el calendario es orientativo. La preferencia de movimiento reducido desactiva el trazado y la transición.
- **Ver terminado** muestra una simulación exterior del edificio al final del calendario realista. Puedes girarlo y pulsar las distintas partes. **Volver a hoy** recupera el seguimiento automático. Si habías elegido otro mes, **Volver al mes** recupera esa fecha. El deslizador y la reproducción vuelven a la vista en sección con los garajes.
- El modelo vectorial toma como referencia las [imágenes públicas de Adrio Sevilla III de Aelca](https://www.aelca.es/es/proyectos/adrio-sevilla-iii/). Las proporciones, las terrazas, la calle y la distribución de la cubierta con piscina son ilustrativas. La vista final no acredita el avance de las obras.

**Activación desde 3.8.** Publica la interfaz y el servicio de caché 3.9.0 juntos. No requiere SQL, permisos ni cambios de configuración en Supabase.

### Versión 3.8

- **Lupa** o **Ctrl/⌘ + K** abre la búsqueda global. Combina una fecha, palabras sin tildes, una fase o una perspectiva. Por ejemplo, prueba «fachada 19/12/2026». Filtra por tipo y pulsa Intro para abrir el primer resultado. Solo se consulta el contenido público cargado en la página.
- **Campana** permite elegir avisos de fotos publicadas, observaciones, comentarios y cambios del calendario. Están desactivados de inicio. Se comprueban al consultar el portal, al volver a la pestaña y al entrar de nuevo. Si lo solicitas y el navegador lo permite, también aparece una notificación del sistema con los recuentos. Con la web cerrada no hay envío remoto en tiempo real. Las preferencias y las fechas de los últimos avisos se guardan en este navegador. «Desactivar todos» cancela los avisos. El correo de moderación existente sigue funcionando por separado.
- **Diario de obra → Informe PDF** permite elegir un mes y hasta cuatro fotos del álbum. Incluye las publicaciones del periodo y el calendario vigente al descargar el informe. La marca dorada identifica las fases previstas para ese mes. Un informe puede indicar datos parciales si una fuente no está disponible. Necesitas conexión para descargar el generador y las fotos que falten. El informe se crea en tu dispositivo.
- **Administración → Calendario** compara las entregas y cuenta las fases modificadas del borrador antes de publicarlo. En **Fotografías** verás la proporción de imágenes clasificadas por perspectiva y podrás abrir la siguiente sin etiqueta.
- La caché temporal descarta primero las imágenes usadas hace más tiempo y limita tanto la cantidad como el tamaño de las imágenes en memoria. Los presupuestos son menores en pantallas estrechas. Si el índice del álbum no cambia se conserva la colección existente. La biblioteca local pdf-lib 1.17.1 (licencia MIT en `vendor/pdf-lib-LICENSE.md`) se carga solo al generar un informe.

**Activación desde 3.7.** Publica la interfaz y el servicio de caché 3.8.0. No hay migraciones, secretos, permisos ni tareas de Supabase que configurar.

### Versión 3.7

- **Fotos de la obra → Galería** permite recorrer un año en mosaicos por mes. Las vistas Día, Mes y Fase se mantienen. Abre una foto y pulsa en la tira de miniaturas para ir a otra fecha. La reproducción de **Evolución** indica el día de captura y la fase asignada. Si falta la fase, aparece una previsión identificada como tal.
- **Comparar** selecciona la primera y la última toma de una misma perspectiva en días distintos. Da prioridad a la perspectiva elegida y después a la que tenga la toma más reciente con otra fecha disponible. La clasificación usa las etiquetas que guarda el administrador. Sin coincidencias se ofrecen todas las fotos para elegir manualmente. Selecciona «Todas» para cambiar la pareja libremente.
- **Plan y foto** (en móvil, **Plan**) muestra la imagen junto al edificio que correspondería a su fecha de captura según el calendario realista publicado actualmente. Es una simulación. La fase asignada a la imagen y la estimación del calendario pueden ser diferentes.
- **Diario de obra** reúne las fotos, observaciones y comentarios en capítulos mensuales. El resumen cuenta cada captura una vez e incluye las actualizaciones publicadas del calendario en horario de Madrid. La selección de fase limita el diario a las fotos y observaciones de esa fase. Puedes saltar a un mes, plegarlo o contraer todos. Las fotos vinculadas al álbum abren el visor. Los adjuntos históricos independientes conservan su propio acceso.

**Activación desde 3.6.** Basta con publicar la web y su caché 3.7.0. El diario consulta las fechas de las revisiones públicas mediante la función existente `adrio_forecasts` cuando cambia la revisión. El resto del diario se mantiene disponible si falla esa consulta. No hay migraciones ni permisos nuevos.

### Versión 3.6

- En **Calendario de obra**, mueve el selector de fecha o pulsa un mes, trimestre o año. El edificio y las fases resaltadas se ajustan a la fecha. Pulsa una fase para ver su ilustración y sus detalles. Si hay fotos del mes, la miniatura abre ese periodo en el álbum.
- **Comparar** muestra los dos edificios en la misma fecha y la diferencia entre entregas. Si estabas siguiendo el día de hoy, se abre una vista previa a mitad del periodo restante. Al salir se recupera la fecha actual, salvo que hayas elegido otra. Pulsa **Ir a hoy** para retomar el seguimiento automático.
- La portada conserva el plan realista publicado. El indicador circular mide el tiempo transcurrido en ese plan. Las entregas muestran cuánto falta en meses y años. Los hitos confirmados se cuentan aparte.
- Pulsa el icono de ampliación para ver el calendario a pantalla completa. En móvil, junta o separa dos dedos sobre el gráfico para cambiar de escala. El selector de vista ofrece también la lista de fases.
- Las ventanas mantienen la **×** arriba a la derecha al desplazarte. También puedes pulsar **Esc**. En las fichas de consulta, los navegadores compatibles permiten tocar el fondo para cerrar. Los formularios de edición conservan el cierre explícito.

Desde la V3.5 solo se actualizan los archivos públicos y la caché. No hay que ejecutar SQL ni cambiar permisos en Supabase.

### Versión 3.5

La portada abre en la fecha de hoy en Madrid. El modelo ilustra el tiempo transcurrido en cada fase del calendario **realista publicado**. Por ejemplo, cada cuarto de la fase de estructura añade el forjado de una planta. Cuando se solapan fases, ambas avanzan y se puede consultar cada ficha. La construcción y la grúa son esquemáticas. Solo los hitos confirmados indican trabajos que el administrador ha dado por terminados.

- Arrastra el edificio para girarlo, pulsa «Girar» o usa las flechas del teclado con el foco en el dibujo. La rotación conserva visibles las dos caras de la sección. Pulsa una zona o el nombre de una fase para abrir su ficha.
- Arrastra el control de fecha o usa las flechas del teclado para avanzar por meses. Los trazos verticales señalan inicios de fase. Las flechas junto al nombre de la fase permiten saltar entre etapas. Si hay fotos del mes, el enlace junto a la fecha abre ese periodo en el álbum.
- Pulsa ▶ para reproducir la construcción desde el principio o continuar desde la fecha elegida. La reproducción se detiene al salir de la portada, cambiar de pestaña o abrir una ficha. Con movimiento reducido, la reproducción manual avanza por meses.
- «Hoy» recupera el seguimiento automático. El portal actualiza el calendario cada minuto mientras está visible y al volver a la pestaña. Cambiar al escenario optimista, comparar previsiones o editar un borrador no cambia la referencia del edificio.
- El tema claro u oscuro controla la iluminación. «Ver fotos» abre las imágenes del álbum, «Pase de fotos» reproduce las fotografías y «Ver edificio» recupera la simulación de hoy.

Esta versión solo actualiza la web. No hay que ejecutar SQL adicional.

### Versión 3.3

**Activación desde 3.2.** Guarda una copia de la base y del bucket histórico. Tras 007, abre SQL Editor como `postgres`, pega [008_admin_and_reliability.sql](migrations/008_admin_and_reliability.sql) completo y ejecútalo una sola vez. No cambies el UID. El script conserva la condición de propietario de 001. Comprueba con `select public.adrio_album_manifest()->>'version' as version;`. Debe devolver 8. Recarga la web. Con 007 se puede consultar el portal, editar borradores y publicar el calendario. La publicación conjunta del diario con imagen espera a 008 para evitar fotos huérfanas.

- **Calendario.** Editar y arrastrar conserva un borrador local por proyecto y administrador. «Guardar borrador» lo guarda de nuevo en el dispositivo. «Previsualizar cambios» muestra periodos, hitos y entregas de ambos escenarios. Solo «Publicar calendario» escribe en el servidor. Las restauraciones, importaciones y correcciones pasan por la misma revisión. Recargar, recuperar conexión o resolver un conflicto no publica cambios.
- **Fotografías.** Pulsa la imagen pendiente para ampliarla. El correo solo lleva un enlace a la revisión con inicio de sesión. El registro privado muestra las 100 decisiones y operaciones recientes. Se conservan 3 pendientes en total y 3 publicadas por día de Madrid. Los envíos de visitantes descartan JPEG idénticos publicados, pendientes o recibidos recientemente. El límite global es de 12 altas en una hora. Una huella diaria de la dirección indicada por la pasarela limita a un envío por origen cada cinco minutos. Es una señal orientativa que puede agrupar a varias personas en una red compartida. Sin cabecera se aplica una espera compartida de 15 segundos. El registro de control se limpia al recibir nuevas solicitudes. Las subidas del administrador usan el mismo límite diario de tres publicadas y no pasan por la cola.
- **Álbum.** Abre una foto desde el álbum para cambiar la fecha. Se actualiza la referencia interna del diario, sin cambiar la fecha de observación. El panel calcula los MiB de JPEG y miniaturas en PostgreSQL. «Generar miniaturas» procesa hasta 50 fotos grandes por tanda y guarda hasta 12 KiB adicionales por imagen. El visor usa siempre el original. Tras la primera lectura, se consultan las firmas mensuales y solo se vuelven a pedir los meses modificados. Si cambian más de tres se reconstruye el índice. La caché de imágenes es de memoria y se invalida al retirar o sustituir fotos.
- **Diario.** Las observaciones con imagen nueva se guardan en la misma transacción que su foto. Si la fecha está completa, los campos son inválidos o la versión ha cambiado, la operación se revierte. Retirar una observación mantiene la foto en el álbum salvo los adjuntos históricos.
- **Historial.** «Descargar copia del portal» genera un TAR con `portal.json`, el calendario publicado, su historial, comentarios, observaciones y fotos publicadas, incluidos los adjuntos históricos disponibles. Es una copia de contenido. Guarda aparte los borradores, la base completa, la cola privada, el registro de moderación, Auth y el bucket. El archivo JSON del calendario se puede importar como borrador.
- **Conexión y seguridad.** Tras instalar 008 y con la web 3.3, el administrador puede elegir «Activar doble factor», escanear el QR en una aplicación TOTP y verificar seis cifras. Conserva una forma segura de recuperar el autenticador. La base exige una sesión `aal2` una vez verificado el factor. La inscripción es voluntaria. Si TOTP está deshabilitado, habilita la inscripción y verificación del autenticador en Supabase Auth antes de comenzar. [Guía de Supabase](https://supabase.com/docs/guides/auth/auth-mfa/totp).

### Versión 3.2

**Diario de obra → Novedades** reúne las últimas 50 publicaciones y el resumen de cambios desde la visita anterior. Al pulsar una novedad se abre su día en el álbum, su entrada en el diario o el calendario. La fecha de la visita se guarda solo en este navegador tras una carga correcta. El recuento empieza a partir de la segunda visita. Las fotos anteriores a 006 sin fecha de publicación siguen en el álbum y no generan avisos ficticios. Los siete indicadores de hitos abren las fichas de las fases.

**Visor del álbum.** Abre una foto y desliza a los lados, usa las flechas o amplía con dos dedos. Puedes compartir el día, el mes o una foto concreta. Un enlace individual comprueba la versión de la foto para evitar abrir una sustitución. «Comparar fotos» permite elegir dos tomas, mover la línea divisoria y alternar entre la imagen completa y «Llenar pantalla». «Ver evolución» recorre el álbum de antiguo a reciente. Elige el intervalo, la velocidad de 0,5× a 4× y pulsa Reproducir. Cambiar de pestaña pausa el pase. Ambos modos aparecen con dos fotos publicadas o más.

**Perspectivas.** Una vez instalada 007, abre una foto en el visor como administrador y elige «Perspectiva de la foto». Hay seis opciones y «Sin asignar» para retirar la etiqueta. Cuando haya alguna etiqueta, todos podrán filtrar el visor, la comparación y la evolución por perspectiva.

### Versión 3.1

En móvil, la barra inferior da acceso a Calendario, Fotos y Diario de obra. El calendario abre por trimestres en móvil y por meses en escritorio. El selector **Vista** también permite consultar años o una lista. La vista mensual permite arrastrar barras en modo administrador. **Comparar** muestra los dos intervalos y la diferencia entre las fechas de fin por fase.

**Activación en un proyecto existente**

1. En Supabase, abre **SQL Editor → New query**. Ejecuta `select to_regprocedure('public.adrio_is_admin()'), to_regprocedure('public.adrio_forecasts()');`. Un resultado nulo identifica una función ausente. Realiza el preflight y la copia descritos más abajo. Conserva el UUID de la cuenta existente.
2. Si falta la primera función, ejecuta **migrations/001_production.sql**. Si falta la segunda, ejecuta después **migrations/002_resident_portal.sql**. Cada archivo se ejecuta completo una sola vez. Si detectas una instalación parcial o un error, revisa el inventario antes de repetir. El SQL inicial de la carpeta de pruebas es exclusivamente una referencia.
3. Tras aplicar 002, ejecuta **migrations/003_daily_photos.sql** completa una vez. Reutiliza la cuenta administradora existente. Comprueba el resultado con `select * from public.adrio_photo_index();`. Una tabla vacía es normal si aún no se han publicado fotos. El bucket privado `adrio-diary` conserva las fotos antiguas. Antes de cambiar una instalación existente, guarda una copia de la base y del bucket. Ejecuta **migrations/004_photo_moderation.sql** una vez después de 003. Desde la sesión admin de la aplicación, comprueba `select * from public.adrio_pending_photos();` mediante el RPC correspondiente. Una cola vacía es un resultado válido.
4. En **Authentication → Sign In / Providers**, comprueba que Email esté activo y las altas públicas estén desactivadas. En **Users**, verifica la cuenta confirmada y su contraseña. La autorización procede de `adrio_is_admin()`. No hace falta incluir un identificador de usuario en la configuración del navegador.
5. Con el frontend en ensayo, abre la sesión administradora, previsualiza y publica una observación de prueba. Desde un perfil de visitante comprueba la fotografía, filtra por fase y compara dos fechas. Retira la publicación en ensayo y verifica su desaparición al actualizar. Prueba el registro de hitos y la restauración en la copia. La tabla pública del calendario y el RPC del histórico resumido no exponen los borradores ni los datos de Auth.
6. Aplica la migración 005 siguiendo las instrucciones de fotos con fecha y avisos. Guarda una copia de seguridad antes de cambiar el esquema. Con 005 instalada, ejecuta una sola vez el archivo completo [006_photo_dates_and_phases.sql](migrations/006_photo_dates_and_phases.sql) en **SQL Editor → New query**. El script sustituye la función del índice dentro de la transacción y conserva las fotos. Comprueba con `select taken, slot, published_at, phase_id from public.adrio_photo_index() limit 3;`. Puede no haber filas. Las fotos anteriores a 006 conservan su fecha de captura y tienen la fecha de publicación a nulo porque se desconoce.
7. La web es compatible con 005 durante la transición. Hasta aplicar 006, la fecha de actualización de las fotos utiliza la fecha de captura y no aparece el selector de fase. Tras ejecutar 006 recarga la web. No hay que cambiar la cuenta, el UID, las claves ni los avisos.

8. Para la V3.2, con 006 ya instalada y una copia de seguridad reciente, ejecuta [007_photo_perspectives.sql](migrations/007_photo_perspectives.sql) una sola vez en **SQL Editor → New query**. El script reemplaza el índice público de fotos aprobadas dentro de una transacción. Comprueba con `select taken, slot, perspective from public.adrio_photo_index() limit 3;`. Es normal obtener valores nulos antes de etiquetar o una tabla vacía. Recarga la página. Con 006 sigue funcionando la web sin las etiquetas.

**Álbum por días.** El visitante envía una foto a una cola privada de hasta 3 pendientes en total, aunque sean de días distintos. En **Panel → Fotografías → Fotos pendientes**, el administrador puede aprobarla para el día del envío o rechazarla. Supabase asigna las plazas al publicar, con un máximo de tres por día según la hora de Madrid. Si el día de hoy está completo, se bloquean también los envíos de hoy. Las subidas del administrador desde el álbum y el diario se publican directamente si hay plaza. Al eliminar una foto publicada se libera su plaza. Si era antigua, se retira del álbum y sigue disponible en su observación original.

El navegador convierte JPEG, PNG o WebP de hasta 12 MiB a JPEG de hasta 1440 píxeles de lado mayor y 160 KiB, y elimina los metadatos. La portada muestra una foto del día de captura más reciente. Desde 006, «Última actualización» tiene en cuenta cuándo se publican las fotos nuevas, incluso las históricas. Las nuevas fotos adjuntas a una observación se guardan en la fecha de esa observación.

El álbum se puede ver por día, mes, fase o en la galería anual. Por defecto, cada foto se asocia a las fases que coinciden con su mes en el calendario realista publicado. El administrador puede elegir una fase en el selector de cada foto publicada. La asignación permanece aunque cambien las previsiones. Para deshacerla, elige **Automática**. Los marcadores del calendario abren el álbum y permiten elegir mes si hay varios en el periodo. **Fotos previas al inicio** permite consultar el archivo anterior a la primera fase sin ampliar el eje temporal.

**Copias.** Los nuevos JPEG se guardan en PostgreSQL en `adrio_private.daily_photos`. Con tres JPEG del tamaño máximo se guardan hasta 480 KiB de imagen por día. Incluye esta tabla, la cola `adrio_private.photo_queue`, el diario, los comentarios y el contenido histórico del bucket en las copias de seguridad. La exportación JSON del calendario contiene la planificación. Una foto nueva adjunta a una observación también se publica en el álbum diario y permanece allí si se retira la observación.

**Comentarios.** En el diario, la sesión administradora permite publicar texto con fecha y eliminarlo. Los comentarios y las observaciones se muestran juntos en un único diario ordenado por fecha; el filtro por fase muestra solo observaciones. Las explicaciones anteriores se incorporan al diario con la fecha de su revisión.

**Sin conexión.** Tras una visita con conexión, el trabajador de servicio conserva los archivos estáticos permitidos y el navegador conserva la última planificación pública validada. El histórico y las fotos requieren conexión tras recargar. La caché excluye configuración, respuestas de Auth y API, fotografías y URLs de sesión. Los borradores del administrador mantienen su almacenamiento separado por proyecto y cuenta. Cuando cambien los archivos estáticos, incrementa la versión de caché en `sw.js`. Si cambias de proyecto, actualiza también el origen de caché pública en la etiqueta `adrio-cache-origin` del HTML.

## Probar en el ordenador

Desde la carpeta del repositorio, ejecuta `python3 -m http.server 8080 --bind 127.0.0.1` y abre `http://127.0.0.1:8080`. El frontend estático funciona sin compilación ni instalación de paquetes. La configuración incluida apunta al proyecto real. Para probar escrituras utiliza otro proyecto o las pruebas simuladas.

## Modelo y archivos

| Archivo | Responsabilidad |
|---|---|
| `config.js` | URL base y clave pública existente |
| `index.html`, `style.css` | Panel, diálogos, tema y política CSP |
| `src/schedule.js` | Calendario por meses, dependencias, solapamientos, validación y lectura del formato original |
| `src/chart.js` | Fases y eje temporal, edición con puntero, cambio confirmado al soltar |
| `src/app.js` | Sesión, formularios, selección de escenario, copias y vistas previas |
| `src/backend.js` | Cliente de Supabase, lectura de la fila pública y llamadas RPC |
| `src/sync.js` | Revisión publicada, borrador pendiente, reintentos y conflictos |
| `vendor/` | Supabase JS 2.119.2 y licencia MIT. Para actualizar, sustituye el archivo por la distribución UMD de una versión exacta, actualiza la referencia y repite las pruebas |
| `migrations/` | Inventario de solo lectura y migración transaccional 001 |
| `tests/` | Pruebas de dominio, sincronización, navegador y PostgreSQL |

El mes cero es diciembre de 2026. El fin es exclusivo. Una fase que va de diciembre a marzo dura tres meses. Cada fase depende de la anterior. Las tablas de solapamiento de `schedule.js` y la validación SQL tienen que coincidir. Al editar se conserva la holgura adicional de cada descendiente. La previsión realista y la optimista se editan por separado. Confirmar un hito copia las fechas al otro escenario y bloquea ambos. Una incompatibilidad con las dependencias exige revisar las fechas antes de confirmar. La aplicación admite inicios desde cinco años antes de la base y fines hasta veinte años después.

La fila 1 de `public.schedule` contiene la publicación. La lectura convierte el formato original en memoria. La primera publicación del administrador guarda la versión 2 y una proyección compatible con el lector anterior. La base comprueba la revisión, conserva la versión previa e incrementa el número en una sola transacción. Un cambio de escenario no entra en este flujo.

## Preparar Supabase y verificar el esquema existente

1. En el proyecto correcto, abre **Connect** y copia la Project URL. En **Settings → API Keys** identifica la publishable key. Comprueba ambos valores en `config.js`. La URL debe terminar en `.supabase.co`, sin `/rest/v1/`, `/auth/v1/`, parámetros o fragmentos. Si cambias de proyecto, actualiza también el host de `connect-src` en `index.html`. Conserva los valores actuales para Adrio III.
2. En **SQL Editor → New query** ejecuta `migrations/preflight.sql`. Conserva los resultados en privado. El archivo original de creación se conserva en `tests/fixtures/original-setup.sql` con el marcador de UUID. Se usa para pruebas locales. En una base existente se aplican las migraciones pendientes en orden. Comprueba la fila 1, el tipo JSON de estado, las columnas del historial y sus marcas de tiempo. Revisa todas las funciones, vistas, reglas de acceso y disparadores que permitan leer historial o modificar esas tablas. Si existen rutas adicionales con permisos elevados, ajusta la migración en una copia antes de aplicarla. Comprueba también las concesiones heredadas de otros roles.
3. Haz una copia privada de datos y esquema. Desde **Connect**, usa los datos de la conexión directa o el *session pooler*. Con el cliente PostgreSQL compatible y las variables libpq `PGHOST`, `PGPORT`, `PGDATABASE` y `PGUSER` configuradas, ejecuta `pg_dump -W -Fc -n public -f adrio-antes.dump`. Guarda la copia fuera del repositorio. Restaura primero en una base de ensayo que ya contenga Auth y los roles de Supabase. Para copias posteriores incluye también `-n adrio_private`.
4. Compara el inventario con el esquema original: `schedule_history(revision bigint primary key, state jsonb, updated_at timestamptz)` y `save_schedule(bigint,jsonb)`. Contrasta el UUID de esa función con el de la nueva función de autorización. Revisa cualquier restricción o disparador existente que exija campos de estado concretos. La migración está pensada para un proyecto dedicado. Cambia también los privilegios predeterminados del rol que la ejecuta para futuros objetos. Revisa el efecto en otras aplicaciones si comparten base.
5. En **Authentication → Sign In / Providers**, habilita el proveedor Email y desactiva **Allow new users to sign up** y los accesos anónimos de Auth. La lectura pública funciona con la clave pública. En **Authentication → Users**, verifica el correo y el UUID de la única cuenta administradora. El UUID debe coincidir con el que comprueba `adrio_is_admin()` en la migración 001. Si es una instalación nueva, **Add user → Create new user**, introduce correo y contraseña, confirma la cuenta y usa su UUID en la función de autorización. Para la instalación existente conserva su UUID.
6. Si la cuenta existente se creó mediante enlace mágico y carece de contraseña, asígnala una vez mediante la administración de usuarios. Si tu panel no ofrece esa edición, utiliza la operación oficial `auth.admin.updateUserById(uuid, {password})` desde un entorno administrativo privado con el SDK y una clave secreta. Introduce el secreto y la contraseña mediante el gestor de secretos de ese entorno. No los pongas en el sitio, el historial de comandos, Git ni capturas. Confirma que el correo de la cuenta pertenece al administrador.
7. En el **SQL Editor** de ensayo, abre una nueva consulta, pega el archivo completo `migrations/001_production.sql` y pulsa **Run** una vez como propietario. Si falla, la transacción se revierte. Revisa el error antes de repetir. La migración conserva los registros, cierra el RPC antiguo, restringe ambas tablas y añade las revisiones nuevas a la misma tabla `public.schedule_history`. Solo el RPC autorizado puede publicar o restaurar. Conserva `adrio_private` fuera de los esquemas expuestos por la Data API.
Después de 001, ejecuta `migrations/002_resident_portal.sql` completa en otra consulta. Crea el diario, el histórico público resumido y el bucket privado con sus políticas. Revisa las instrucciones del portal al inicio de este documento.

8. Sirve una copia del frontend con la URL, clave y CSP de ensayo; configura el UUID de ensayo en la base. Abre una ventana privada, cambia el escenario y comprueba que solo hay lecturas de `schedule`. Entra con una cuenta distinta del administrador y verifica la vista de lectura. Entra con el administrador, cambia un mes, recarga, comprueba la publicación desde otra ventana y restaura la revisión desde **Historial**. Repite con dos ventanas editando la misma revisión para comprobar el conflicto. El SQL Editor con rol propietario no reproduce las restricciones de un visitante.
9. Con la copia verificada y autorización para el despliegue, repite los pasos de copia, Auth y migración en producción. Guarda la salida del preflight y la revisión anterior para poder comparar. Ejecuta la migración antes del cambio de frontend.

### Aviso por correo de fotos pendientes y fotos con fecha (migración 005)

`migrations/005_notify_and_dated_photos.sql` añade dos cosas:

- **Aviso por correo.** Cuando un visitante deja una foto en la cola, la base de datos envía un correo al administrador con un enlace de revisión. Desde 008 el aviso ya no incluye el archivo (`?revisar=<id>`). El enlace abre la web, pide iniciar sesión si hace falta y señala esa foto en **Fotos pendientes**. No se puede aprobar desde el correo sin iniciar sesión. Como la cola admite 3 fotos, nunca llegan más de 3 avisos seguidos sin revisar.
- **Fotos del administrador con fecha.** `adrio_add_photo_on` permite al administrador publicar en cualquier día entre el 1 de enero de 2020 y hoy, con el mismo límite de 3 fotos por día. En la web puede elegir varias fotos a la vez; cada una toma la fecha de la cámara (EXIF) o, si no la tiene, la del archivo, y se puede cambiar antes de publicar.

Pasos, una sola vez:

1. Crea una cuenta en [Resend](https://resend.com) con el correo donde quieres recibir los avisos. En **API Keys** crea una clave con permiso **Sending access** (solo envío).
2. En el **SQL Editor** de Supabase guarda la clave y tu correo en Vault. No los pongas en el repositorio:
   `select vault.create_secret('re_...', 'adrio_resend_key');`
   `select vault.create_secret('tu-correo@ejemplo.com', 'adrio_notify_to');`
   Sin un dominio verificado en Resend, el remitente es `onboarding@resend.dev` y solo puede enviar al correo de tu cuenta de Resend. Si verificas un dominio, guarda también el remitente: `select vault.create_secret('Adrio III <avisos@tu-dominio.com>', 'adrio_notify_from');`
3. Ejecuta `migrations/005_notify_and_dated_photos.sql` completa, una vez, después de 004. Activa la extensión `pg_net` si no lo estaba.
4. Prueba: desde una ventana privada envía una foto. Debe llegarte el correo en uno o dos minutos. Si no llega, consulta `select status_code, error_msg, content from net._http_response order by created desc limit 5;` (las respuestas se guardan unas horas).

La clave viaja en la cabecera de la petición, y pg_net guarda las peticiones pendientes en `net.http_request_queue` hasta enviarlas. La migración retira el acceso a esas tablas a los roles de la web, pero cualquier rol con acceso directo a la base podría leerla mientras tanto. Por eso conviene una clave de solo envío. Para cambiar la clave, el correo o desactivar los avisos, edita o borra los secretos desde la sección **Vault** del panel de Supabase (o con `vault.update_secret`); sin secretos no se envía nada y las fotos siguen entrando en la cola.

[Configuración de Auth](https://supabase.com/docs/guides/auth/general-configuration) · [Contraseñas](https://supabase.com/docs/guides/auth/passwords) · [Administración de una cuenta existente](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid)

## Publicar y volver atrás

1. Guarda el SHA servido antes del cambio. Para retirar la V4.8, vuelve a desplegar la interfaz de la V4.7 (`ea0ce3e`). Se conservan las fotos y las fichas cifradas. Puedes conservar 009 y sus datos. Ejecuta las pruebas y abre una pull request hacia `main`.
2. Al fusionar, GitHub Actions ejecuta **Publicar web** y despliega solo los archivos de la web en Pages. El SQL se aplica por separado. Para retirar la V3.3, conserva 008 y restaura la interfaz de a554c4f solo para lectura. La 3.2 publica automáticamente y no tiene verificación TOTP. Con un factor registrado, recupera la administración volviendo a desplegar la interfaz compatible.
3. Abre la URL pública en una ventana privada. Deben aparecer siete fases y una fecha de publicación. En **Network**, la lectura debe terminar en `/rest/v1/schedule` y devolver 200. Comprueba ambos escenarios y un enlace de WhatsApp en el móvil. Ensaya las operaciones de escritura en la copia de pruebas.
4. Ante un fallo visual, prepara una PR con los archivos estáticos del último despliegue bueno y conserva la URL base corregida. **Para volver al prototipo d8b8b6f usa solo una vista pública de emergencia**. Su HTML anterior insertaba datos sin escapar y compartía la URL completa. Es preferible volver a la última revisión endurecida o corregir la rama actual. La migración mantiene el formato de lectura antiguo y bloquea sus escrituras. Mantén cerrados los permisos anteriores.
5. Si el problema son las fechas, usa **Historial → Historial de publicaciones → Revisión → Cargar como borrador → Previsualizar cambios → Publicar calendario**. Esto crea una revisión. Si el problema es el esquema, conserva el volcado y prepara una migración correctiva verificada en la copia. Una restauración completa del volcado sobre producción podría perder revisiones posteriores.

[Configuración de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Operación y recuperación

- El estado inicial sin conexión permite consultar ambos escenarios. Si una lectura posterior falla, se conserva en memoria la última publicación confirmada con su fecha. Para una carga totalmente desconectada también deben estar disponibles los archivos del sitio.
- El administrador edita una publicación verificada. Al soltar la barra, confirmar el mes o marcar un hito, el navegador conserva el borrador con su revisión, URL del proyecto y UUID. El servidor solo recibe el calendario tras una confirmación explícita. Una pestaña visible comprueba la publicación cada minuto y vuelve a comprobarla al recuperar conexión o visibilidad.
- Ante un conflicto, exporta el borrador JSON, descártalo para cargar la última publicación y revisa las diferencias antes de volver a editar. Importar una copia completa permite restaurar los dos escenarios y los hitos históricos. Revisa la vista previa y confirma solo la revisión que deseas publicar. Mantén una única pestaña editora por perfil de navegador para evitar que dos borradores locales compartan almacenamiento. Usa perfiles distintos para probar edición concurrente.
- Los navegadores privados pueden borrar los cambios locales al cerrar. Si el almacenamiento falla, exporta el JSON antes de salir. El prototipo dejaba borradores sin identificación de propietario en la clave `adrio-pending`. Si existe uno, conserva en privado el objeto `pending` de esa clave e impórtalo manualmente después de comprobar su procedencia y revisar la vista previa.
- Si falla el acceso, comprueba correo confirmado, contraseña, UUID, proveedor Email, red y disponibilidad del proyecto. Un error de permisos al verificar el administrador puede indicar que falta la migración. Tras corregirla vuelve a iniciar sesión. Las operaciones normales de acceso no envían correo.
- Si aparece un error de conexión, comprueba el host en la red del navegador, la clave pública, el CSP y la fila 1. Un 404 con ruta duplicada apunta a una URL base incorrecta. Una fila ausente o un estado inválido necesitan revisión en SQL Editor. Evita inicializar o sobrescribir la base para salir de ese error.
- En Free, revisa **Usage** y conserva copias externas periódicas. Supabase puede pausar proyectos con poca actividad durante siete días. Para reactivarlo selecciona el proyecto pausado en el panel y pulsa **Restore project** si está disponible. Comprueba la fecha de restauración que muestre el panel. Cuando vuelva a estar activo, recarga y verifica la publicación. [Disponibilidad y copias en Free](https://supabase.com/docs/guides/deployment/going-into-prod)
- El CSP se entrega mediante una etiqueta meta. Pages no ofrece configuración de cabeceras HTTP propias para este sitio. Directivas como `frame-ancestors` requieren una cabecera y no se pueden aplicar desde esa etiqueta. Los sitios Pages bajo el mismo dominio comparten origen y almacenamiento web. Aloja únicamente proyectos de confianza bajo ese origen o utiliza un dominio dedicado. El SDK mantiene la sesión en el navegador. Protege el origen y el dispositivo administrador. No publiques secretos en ningún archivo servido por Pages.

## Pruebas

El flujo **Validar portal** ejecuta las tres suites en las solicitudes de cambios hacia main. Con Node 24, ejecuta `node --test tests/*.test.js`. Las pruebas adicionales usan herramientas de desarrollo opcionales. Instálalas en una copia de trabajo con `npm install --no-save --package-lock=false @electric-sql/pglite@0.3.14 playwright@1.62.1`. Ejecuta `node tests/postgres.mjs`, después `npx playwright install chromium` y `node tests/browser.mjs`. Puedes indicar un navegador instalado con `BROWSER_EXECUTABLE` y una carpeta de capturas con `SHOTS`. PostgreSQL usa una base efímera con datos de prueba. Playwright simula el servicio Auth y la API. La distribución del sitio no necesita ninguna de estas herramientas.
