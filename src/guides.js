import { element } from './chart.js?v=4.8.0'

const topics = {
  inicio: [
    'Portada y previsiones',
    [
      '¿Qué representa el edificio?',
      'Al abrir la página ves la fase prevista para hoy en el calendario realista publicado. Pulsa su nombre para consultar los trabajos. Si coinciden varias fases, puedes abrir también las marcadas con +.',
    ],
    [
      'Recorrer la obra',
      'Arrastra el edificio para girarlo. Usa las flechas de fase para saltar de etapa o mueve la barra para elegir un mes. ▶ reproduce la construcción y Hoy vuelve al seguimiento automático. Ver terminado muestra el final del plan y permite recuperar la fecha que estabas viendo.',
    ],
    [
      'Ver imágenes reales',
      'Ver fotos cambia la maqueta por el álbum. Pulsa la imagen para ampliarla o su fecha para consultar ese día. El contador junto al mes abre las fotos de ese periodo.',
    ],
    [
      'Leer los indicadores',
      'Pulsa una fecha de entrega para abrir su escenario. El círculo mide cuánto tiempo del plan ha pasado. El administrador marca con ✓ las fases que ha confirmado como terminadas.',
    ],
  ],
  calendario: [
    'Calendario de obra',
    [
      'Comparar entregas',
      'Realista y Optimista son estimaciones mensuales. Comparar muestra las dos previsiones para la misma fecha. La portada sigue usando el plan realista.',
    ],
    [
      'Recorrer el gráfico',
      'Elige una fecha con la barra o pulsa un periodo. Amplía el calendario con el icono de las esquinas. En móvil usa dos dedos para cambiar la escala o elige la vista de lista.',
    ],
    [
      'Interpretar los plazos',
      'Dos barras que se solapan indican trabajos simultáneos. El borde discontinuo señala que ha pasado el fin previsto sin confirmación. Solo ✓ confirma el final de una fase.',
    ],
    [
      'Volver al presente',
      'Pulsa Ir a hoy para recuperar el seguimiento automático. Si hay una miniatura del mes, ábrela para consultar sus fotos.',
    ],
  ],
  edificio: [
    'Explorador del edificio',
    [
      'Por fases y Capas',
      'Selecciona una fase para consultar sus fechas y fotos. En Capas puedes ocultar partes del edificio para ver qué hay detrás. Los dos niveles inferiores son los garajes −1 y −2.',
    ],
    [
      'Plantas y Mapa',
      'Elige un nivel y un portal para orientarte. En Mapa selecciona una zona para ver sus fotos. Los dos sótanos comparten las imágenes de garajes.',
    ],
    [
      'Exterior 3D y Aérea',
      'Arrastra para girar la maqueta. Usa los controles de zoom para acercarte y Aérea para situar las fachadas. La maqueta es orientativa.',
    ],
    [
      'Ver la evolución de una zona',
      'En móvil, Vista 3D abre el exterior terminado. Para consultar la fase de portada, pulsa Explorar edificio. En Exterior 3D abre Fotos de obra. Elige una cámara o una zona de la lista y recorre las fechas. Con fotos de dos días distintos puedes comparar el antes y el después.',
    ],
  ],
  vivienda: [
    'Mi vivienda',
    [
      'Configurar la ficha',
      'Basta con indicar portal y planta. Puedes añadir tu puerta, garaje y trastero. La previsión de entrega corresponde al edificio completo.',
    ],
    [
      'Localizar en 3D',
      'La ubicación es aproximada. Si la puerta no está documentada, verás la planta y el acceso. Los números de plaza y trastero son referencias personales.',
    ],
    [
      'Mantener la ficha privada',
      'Por defecto la ficha es temporal y se descarta al ocultar la pestaña, recargar o tras diez minutos de inactividad. Si eliges guardarla, quedará cifrada en este navegador y se bloqueará al ausentarte.',
    ],
    [
      'Si olvidas la frase',
      'No se puede recuperar ni sincronizar la ficha. Puedes borrar la copia bloqueada y empezar de nuevo. Borrar los datos del sitio también puede eliminarla.',
    ],
  ],
  fotos: [
    'Fotos de la obra',
    [
      'Encontrar una toma',
      'Día salta entre fechas con fotos. Mes y Galería agrupan las capturas por fecha. Fase agrupa los trabajos. Fotos en 3D permite elegir una zona en la maqueta.',
    ],
    [
      'Comparar imágenes',
      'Desliza para cambiar de imagen y amplía con dos dedos. Compartir crea un enlace a la foto. En Comparar elige dos tomas. Para ver mejor los cambios, busca el mismo encuadre en dos días distintos. En Plan verás la simulación del calendario realista actual para la fecha de captura.',
    ],
    [
      'Seguir una zona',
      'En Fotos en 3D, los números cuentan las fotos de cada zona. Sin ubicar reúne las que aún no tienen una posición asignada. En Antes y después, arrastra la línea central para comparar dos fechas.',
    ],
    [
      'Repetir un encuadre',
      'En el formulario del álbum abre la guía de encuadre, elige una referencia y activa la cámara. Ajusta la transparencia para alinear las fachadas. Usar esta foto la deja lista para revisar antes de enviarla.',
    ],
    [
      'Enviar una foto',
      'Elige una imagen y pulsa Enviar para revisión. Como visitante, tu foto se asigna al día del envío. Evita caras y matrículas visibles. El administrador revisa los envíos antes de publicarlos. Caben tres pendientes en total y tres publicadas por día de Madrid. Un envío pendiente no reserva plaza.',
    ],
  ],
  diario: [
    'Diario de obra',
    [
      'Seguir un mes',
      'Usa Ir al mes para saltar a un capítulo. Pulsa su encabezado para plegarlo o abrirlo. Abre una foto para verla ampliada.',
    ],
    [
      'Seguir una fase',
      'Selecciona una fase para limitar el diario a sus fotos y observaciones. Vuelve a todas las fases para recuperar los comentarios generales del administrador.',
    ],
    [
      'Guardar un informe',
      'En Informe PDF elige un mes y hasta cuatro fotos. El documento se genera en tu dispositivo con el calendario vigente al descargarlo. Comprueba si hay avisos de datos parciales.',
    ],
  ],
  herramientas: [
    'Búsqueda, avisos y tema',
    [
      'Buscar en todo el portal',
      'Pulsa la lupa o Ctrl/⌘ + K. Prueba con «fachada» o una fecha como «19/12/2026». Filtra por tipo de resultado y pulsa Intro para abrir el primero. La búsqueda utiliza el contenido público cargado.',
    ],
    [
      'Recibir avisos',
      'Abre la campana o Menú en móvil y elige los cambios que quieres seguir. Los avisos se comprueban al consultar el portal y al volver. Con la web cerrada no hay avisos en tiempo real.',
    ],
    [
      'Cambiar el tema',
      'Elige Claro, Oscuro o Sistema en la cabecera o en Menú. Sistema sigue la apariencia del dispositivo.',
    ],
  ],
  admin: [
    'Administración',
    [
      'Publicar fechas e hitos',
      'Los cambios del calendario quedan en un borrador local. Revisa las entregas en Previsualizar cambios y confirma con Publicar calendario. Solo marca como terminados los trabajos verificados.',
    ],
    [
      'Moderar fotos',
      'En Fotografías abre la miniatura, comprueba la fecha y revisa si aparecen datos personales. Aprobar ocupa una plaza del día. Rechazar descarta el envío. Las fotos que subas como administrador se publican directamente.',
    ],
    [
      'Corregir el álbum y el diario',
      'Abre una foto desde el álbum para ajustar su fecha, zona y comentario. En Diario puedes crear una observación o gestionar comentarios. Se publican al guardarlos, sin esperar al calendario.',
    ],
    [
      'Recuperar una versión',
      'En Historial puedes restaurar un calendario como borrador y revisarlo antes de publicar. La copia del portal incluye contenido publicado. Conserva aparte los borradores y las copias de la base de datos.',
    ],
  ],
}

export function guidance(phone) {
  const $ = (id) => document.getElementById(id)
  const menu = $('siteMenu'),
    sheet = $('siteSheet'),
    dialog = $('guideDialog'),
    select = $('guideSection')
  function positionTools() {
    if (phone.matches) $('sheetTools').append($('headerTools'))
    else {
      sheet.close()
      menu.before($('headerTools'))
    }
  }
  positionTools()
  phone.addEventListener('change', positionTools)
  menu.onclick = () => {
    $('homeShortcut').hidden = $('myHome').hidden
    sheet.showModal()
  }
  sheet.addEventListener(
    'click',
    (event) => {
      if (event.target.closest('button:not(.dismiss), a')) sheet.close()
    },
    true,
  )
  function render() {
    const [, ...items] = topics[select.value]
    $('guideContent').replaceChildren(
      ...items.flatMap(([label, body]) => [
        element('dt', label),
        element('dd', body),
      ]),
    )
    dialog.scrollTop = 0
  }
  select.onchange = render
  for (const button of document.querySelectorAll('[data-guide]')) {
    button.setAttribute('aria-haspopup', 'dialog')
    button.setAttribute('aria-controls', 'guideDialog')
    button.onclick = () => {
      select.replaceChildren()
      for (const [key, [label]] of Object.entries(topics)) {
        if (key === 'admin' && $('admin').hidden) continue
        select.add(new Option(label, key))
      }
      select.value = button.dataset.guide
      render()
      dialog.showModal()
    }
  }
}
