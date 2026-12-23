const EN_QUE_ORDEN = { t: 'Tenemos {antes} y su hermano, {hermano}. ¿En qué orden los juntamos?', opciones: ['{antes} y después {hermano}', '{hermano} y después {antes}'] };
const QUE_HACEMOS = { t: 'Para {tramo}, aquí tenemos {aqui} y en la otra copia, {otro}. ¿Qué hacemos?', opciones: ['Bajar a mirar sus dos hijos', 'No bajar: ahí todo es igual'] };

export default {
	// ---- Construir
	'construir.bloques': { t: 'Los datos van en {cuantos} {cuantos|bloque|bloques}. Aquí cada bloque es una palabra; en la vida real sería un trozo de archivo.' },
	'construir.hoja': {
		t: 'Hacemos una cuenta con las letras de «{palabra}» y sale {resumen}. Ese código corto es su resumen: el mismo bloque da siempre el mismo.',
		porque: 'La cuenta se llama función hash. Los resúmenes de verdad son mucho más largos, y nadie sabe fabricar dos bloques distintos con el mismo. Estos son de juguete: solo cuatro cifras, que van del 0 al 9 y de la a a la f.'
	},
	'construir.hojas': { t: 'Hacemos lo mismo con {resto|el bloque que queda|los bloques que quedan}. Estos primeros resúmenes son las hojas del árbol.' },
	'construir.pareja': {
		t: 'Ahora se resumen los resúmenes. Escribimos {izq} y {der} seguidos, repetimos la cuenta y sale {resumen}: es el padre de los dos.',
		porque: 'El orden importa: con los mismos dos resúmenes al revés saldría otro código.'
	},
	'construir.resto': { t: 'Hacemos lo mismo con {otros|la pareja que queda|las parejas que quedan} en esta ronda.' },
	'construir.ronda': { t: 'Otra ronda: había {antes} resúmenes sin padre, y los juntamos de dos en dos. {nuevos|Sale|Salen} {nuevos} {nuevos|nuevo|nuevos}.' },
	'construir.impar': {
		t: 'Eran impares y {suelto} se ha quedado sin pareja. Espera tal como está hasta la ronda siguiente.',
		porque: 'Otra solución es juntarlo consigo mismo, como hace Bitcoin. Pero así dos listas distintas pueden acabar con la misma raíz, y hay que añadir comprobaciones para evitarlo.'
	},
	'construir.raiz': {
		t: 'Solo quedan dos sin padre: {izq} y {der}. Los juntamos y sale {raiz}. Es la raíz, y depende de los {cuantos} bloques.',
		porque: 'Si cambia una letra de cualquier bloque, cambia su resumen, el de su padre, y así hasta arriba. Por eso basta con apuntar la raíz para vigilarlo todo.'
	},
	'construir.unico': { t: 'No hay más bloques, así que {raiz} es también la raíz: el resumen de todos los datos.' },

	// ---- Cambiar un bloque
	'cambiar.igual': { t: 'El bloque {posicion} ya era «{palabra}». Con los mismos datos salen los mismos resúmenes: nada que rehacer.' },
	'cambiar.bloque': {
		t: 'El bloque {posicion} pasa de «{viejo}» a «{palabra}». {rehechos|Queda anticuado|Quedan anticuados} {rehechos} {rehechos|resumen: el que depende|resúmenes: los que dependen} de él.',
		porque: 'Son su hoja y todo lo que hay encima de ella, hasta la raíz. Los demás resúmenes no usan ese bloque para nada.',
		pregunta: { t: 'Vamos a poner «{palabra}» en el bloque {posicion}. ¿Cuántos resúmenes habrá que rehacer?' }
	},
	'cambiar.hoja': {
		t: 'Resumimos «{palabra}» y sale {resumen}, en lugar de {antes}.',
		porque: 'La cuenta lo revuelve todo a propósito: aunque cambie una sola letra, el código sale completamente distinto.'
	},
	'cambiar.padre': { t: 'Uno de sus hijos ha cambiado, así que el padre se rehace: juntamos {izq} y {der}, y sale {resumen}.' },
	'cambiar.fin': {
		t: 'La raíz pasa de {vieja} a {raiz}: quien tuviera apuntada la anterior notará el cambio. Hemos rehecho {rehechos} de {total} {total|resumen|resúmenes}.',
		porque: 'Se rehace, como mucho, uno por nivel. Con un millón de bloques, serían unos 21 resúmenes de casi dos millones.'
	},

	// ---- Prueba de pertenencia
	'probar.empieza': {
		t: 'Un desconocido nos dice que el bloque {posicion} es «{palabra}». Nosotros solo guardamos la raíz, {raiz}. Lo que no tenemos se deja vacío en el dibujo.',
		porque: 'La raíz ocupa muy poco y tiene que venir de un sitio de confianza. Todo lo demás puede dárnoslo cualquiera, porque lo vamos a comprobar.'
	},
	'probar.pide': {
		t: 'No hace falta pedir los {bloques} bloques. {cuantos|Basta|Bastan} {cuantos} {cuantos|resumen|resúmenes}: en cada pareja del camino a la raíz, el hermano que nos falta.',
		porque: 'A eso se le llama prueba de pertenencia. Con el bloque y los hermanos se puede rehacer el camino entero hasta arriba.'
	},
	'probar.hoja': { t: 'Empezamos por el bloque recibido. Resumimos «{palabra}» con la misma cuenta de siempre y nos sale {cuenta}.' },
	'probar.derecha': {
		t: 'El hermano, {hermano}, está a la derecha, así que va después: juntamos {antes} y {hermano}, y sale {cuenta}.',
		caso: 'Hermano a la derecha',
		porque: 'La prueba tiene que decir de qué lado va cada hermano. Con el orden cambiado sale otro código, y rechazaríamos un bloque bueno.',
		pregunta: EN_QUE_ORDEN
	},
	'probar.izquierda': {
		t: 'El hermano, {hermano}, está a la izquierda, así que va antes: juntamos {hermano} y {antes}, y sale {cuenta}.',
		caso: 'Hermano a la izquierda',
		porque: 'La prueba tiene que decir de qué lado va cada hermano. Con el orden cambiado sale otro código, y rechazaríamos un bloque bueno.',
		pregunta: EN_QUE_ORDEN
	},
	'probar.vale': {
		t: 'Nos sale {cuenta}, igual que la raíz de confianza: damos por bueno «{palabra}». {usados|Ha|Han} hecho falta {usados} {usados|resumen ajeno|resúmenes ajenos}.',
		caso: 'Coincide',
		porque: 'Para colar un bloque falso habría que encontrar otros datos que dieran justo esa raíz. Con resúmenes largos, no hay ordenador que lo consiga.',
		pregunta: { t: 'La cuenta nos da {cuenta} y la raíz es {raiz}. ¿Qué pensamos de «{palabra}»?', opciones: ['Que es el bloque auténtico', 'Que no es el bloque auténtico'] }
	},
	'probar.falla': {
		t: 'Nos sale {cuenta} y la raíz de confianza es {raiz}. No coinciden: rechazamos «{palabra}» como bloque {posicion}.',
		caso: 'No coincide',
		porque: 'También fallaría si el bloque fuera bueno y alguien hubiera tocado un hermano de la prueba. En los dos casos, lo recibido no es de fiar.',
		pregunta: { t: 'La cuenta nos da {cuenta} y la raíz es {raiz}. ¿Qué pensamos de «{palabra}»?', opciones: ['Que es el bloque auténtico', 'Que no es el bloque auténtico'] }
	},

	// ---- Dos copias
	'sincronizar.empieza': {
		t: 'Hay otra copia de los datos en otro ordenador, y puede haberse quedado atrás. Le pedimos solo su raíz: {otro}.',
		porque: 'Al construir el árbol, las dos copias empiezan iguales. Los cambios se hacen aquí, y la otra no se entera hasta que se sincroniza.'
	},
	'sincronizar.iguales': {
		t: 'Las dos raíces son {aqui}: las copias ya son iguales. Lo sabemos con un solo resumen, sin enviar ningún bloque.',
		caso: 'Raíces iguales',
		pregunta: QUE_HACEMOS
	},
	'sincronizar.baja': {
		t: 'Los resúmenes {aqui} y {otro} no coinciden: hay algo distinto en {tramo}. Para saber dónde, pedimos los resúmenes de sus dos hijos.',
		caso: 'Distintos',
		pregunta: QUE_HACEMOS
	},
	'sincronizar.salta': {
		t: 'Aquí y allí sale {aqui}: {tramo} {cuantos|es igual|son iguales} en las dos copias. Por ahí no hay nada más que mirar.',
		caso: 'Iguales',
		pregunta: QUE_HACEMOS
	},
	'sincronizar.manda': {
		t: 'La diferencia está en el bloque {posicion}: en la otra copia sigue siendo «{viejo}». Le enviamos «{palabra}» y su resumen ya coincide.',
		caso: 'Bloque distinto'
	},
	'sincronizar.fin': {
		t: 'La otra copia rehace sus resúmenes y llega también a {raiz}. Hemos enviado {mandados} {mandados|bloque|bloques} y pedido {pedidos} de {total} {total|resumen|resúmenes}.',
		porque: 'Solo se baja por donde algo cambia. En un árbol grande con pocos cambios, casi todo se queda sin mirar.'
	}
};
