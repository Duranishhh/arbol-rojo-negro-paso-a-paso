const QUE_TOCA = { t: 'Mira hasta dónde hemos bajado y los bits que quedan. ¿Qué toca?', opciones: ['Seguir por la izquierda', 'Seguir por la derecha', 'Escribir una letra y volver a la raíz'] };

export default {
	'sin.arbol': { t: 'Todavía no hay ningún árbol. Escribe primero un texto y créalo.' },
	'muchas': { t: 'Lo que has escrito tiene {distintas} letras distintas y en el dibujo caben {maximo}. Prueba con uno que repita más.' },

	// ---- Construir ------------------------------------------------------------------
	'inicio': {
		t: 'Un ordenador solo guarda bits: ceros y unos. Con {fijo} {fijo|bit|bits} para cada letra, este texto ocuparía {total}.',
		porque: 'Hay {distintas} letras distintas y cada una necesita una combinación propia de ceros y unos. Si todas miden lo mismo, no se puede con menos de {fijo} {fijo|bit|bits}. ¿Y si las que más salen tuvieran códigos más cortos?'
	},
	'inicio.una': { t: 'Un ordenador solo guarda bits: ceros y unos. En este texto solo sale una letra, {letra}. Vamos a ver qué código le toca.', caso: 'Una sola letra' },
	'contar': { t: 'Contamos cuántas veces sale cada letra. Ninguna sale más que {primera}.' },
	'contar.espacio': { t: 'Contamos cuántas veces sale cada letra. El espacio cuenta como una más y se dibuja como una raya baja.' },
	'contar.una': { t: 'Contamos las veces que sale {letra}: {veces}.' },
	'hojas': {
		t: 'Cada letra empieza como un árbol de un solo nodo que pesa las veces que sale. Esperan en fila: se unirán siempre los dos que menos pesen.',
		porque: 'Van ordenados, del que menos pesa al que más, para tener a mano los dos menores. Un programa los guardaría en un montículo de mínimos, que tiene el menor siempre arriba.'
	},
	'hojas.una': { t: 'La letra es un árbol de un solo nodo, que pesa las veces que sale. Espera a otro con el que unirse.' },
	'une.saca': {
		t: 'Salen de la espera los dos árboles que menos pesan: {a} y {b}.',
		porque: 'Lo que se une pronto acaba más abajo en el árbol, y más abajo quiere decir un código más largo. Por eso se empieza por lo que menos sale.',
		pregunta: { t: '¿Qué dos árboles se unen ahora?' }
	},
	'une.ultimos': { t: 'Solo quedan dos árboles, {a} y {b}: salen los dos de la espera.' },
	'une.padre': { t: 'Los dos cuelgan ahora de un nodo nuevo, que pesa lo que suman: {a} + {b} = {padre}.' },
	'une.raiz': { t: 'Ya no queda nadie en espera: hay un solo árbol. Su raíz pesa {raiz}, tantas como letras tiene el texto.' },
	'vuelve.delante': { t: '{arbol} vuelve a la espera como un árbol más. Pesa menos que {siguiente}, así que va delante.' },
	'vuelve.ultimo': { t: '{arbol} vuelve a la espera como un árbol más. Nadie pesa tanto: va el último.' },
	'vuelve.detras': {
		t: '{arbol} vuelve a la espera y empata con {igual}. En los empates, el árbol nuevo va detrás.',
		caso: 'Empate',
		porque: 'También podría ir delante: saldría otro árbol, pero el texto ocuparía los mismos bits. Lo que importa es seguir siempre la misma norma.'
	},
	'vuelve.delante.empate': {
		t: '{arbol} vuelve a la espera y empata con {igual}. Hemos elegido que, en los empates, el árbol nuevo vaya delante.',
		caso: 'Empate',
		porque: 'Yendo detrás saldría otro árbol, pero el texto ocuparía los mismos bits. Lo que importa es seguir siempre la misma norma.'
	},

	// ---- Los códigos ----------------------------------------------------------------
	'codigos.regla': {
		t: 'Cada enlace a la izquierda vale 0 y cada enlace a la derecha, 1. El código de una letra es el camino desde la raíz.',
		porque: 'Podría ser al revés y funcionaría igual. Es una costumbre, y basta con que quien escribe y quien lee usen la misma.'
	},
	'codigo.frecuente': { t: 'Hasta {letra} se llega con {codigo}: ese es su código. Ninguna letra sale más, y ninguna tiene un código más corto.' },
	'codigo.rara': {
		t: 'Hasta {letra} se llega con {codigo}. Ninguna letra sale menos, y ninguna tiene un código más largo.',
		pregunta: { t: 'Sigue el camino desde la raíz hasta {letra}. ¿Cuál es su código?' }
	},
	'codigo.otra': { t: 'Queda {letra}, que se lee igual, desde la raíz: su código es {codigo}.' },
	'codigo.resto': {
		t: 'Los códigos de las demás se leen igual, desde la raíz: {letras}.',
		porque: 'Las letras están solo en las puntas, así que ninguna está de camino a otra. Por eso ningún código es el comienzo de otro.'
	},
	'coste.menos': {
		t: 'Cada letra gasta las veces que sale por los bits de su código. En total, {bits} bits; con {fijo} por letra serían {total}.',
		porque: 'Ningún otro reparto de códigos gasta menos. El mismo total sale sumando los pesos de los nodos que tienen hijos: cada letra cuenta una vez por cada nivel que baja.'
	},
	'coste.igual': {
		t: 'En total, {bits} bits: lo mismo que con {fijo} por letra. Aquí no se gana nada.',
		caso: 'Sin ahorro',
		porque: 'El ahorro sale de que unas letras se repitan mucho más que otras. Si todas salen más o menos lo mismo, no hay a quién darle un código corto.'
	},
	'coste.dos': {
		t: 'En total, {bits} bits. Con solo dos letras, cada una gasta un bit y menos no se puede.',
		caso: 'Sin ahorro',
		porque: 'Da igual que una salga mucho más que la otra: ningún código puede medir menos de un bit. Hacen falta tres letras o más para que haya algo que ahorrar.'
	},
	'una.arbol': { t: 'No hay con quién unir {letra}: el árbol es una sola hoja y el camino hasta ella no tiene ningún enlace.' },
	'una.codigo': {
		t: 'Un código sin bits no se podría escribir. Por convenio se le da uno, el 0. El texto ocupa {bits} {bits|bit|bits}.',
		porque: 'Sin ningún bit no se sabría cuántas veces sale {letra}. Con un 0 por cada una, basta con contarlos.'
	},

	// ---- Codificar ------------------------------------------------------------------
	'cod.inicio': { t: 'Codificar es cambiar cada letra por su código, uno detrás de otro.' },
	'cod.letra': { t: '{letra} se escribe {codigo}, su camino desde la raíz.' },
	'cod.letra.una': { t: '{letra} se escribe {codigo}, el bit que se le dio por convenio.' },
	'cod.resto': {
		t: 'Con las {quedan} letras que faltaban se hace lo mismo.',
		porque: 'Aquí cada código tiene su casilla para que se vea de quién es. En realidad van pegados: al leerlos se nota dónde acaba cada uno.'
	},
	'cod.falta': {
		t: '{letra} no está en el árbol, así que no tiene código: no salía en el texto con el que se hizo.',
		caso: 'Letra sin código'
	},
	'cod.menos': { t: 'El mensaje ocupa {bits} {bits|bit|bits}. Con {fijo} por letra ocuparía {total}.' },
	'cod.igual': { t: 'El mensaje ocupa {bits} {bits|bit|bits}, lo mismo que con {fijo} por letra. No se gana nada.' },
	'cod.mas': {
		t: 'El mensaje ocupa {bits} bits y con {fijo} por letra serían solo {total}. Sale peor.',
		caso: 'Un árbol que no le va',
		porque: 'El árbol se hizo contando otro texto. Si el mensaje usa sobre todo letras que allí salían poco, le tocan los códigos largos.'
	},

	// ---- Decodificar ----------------------------------------------------------------
	'dec.inicio': { t: 'Para leer los bits se empieza en la raíz. Con un 0 se baja a la izquierda y con un 1, a la derecha.' },
	'dec.inicio.una': { t: 'El árbol es una sola hoja: no hay nada que bajar, y cada 0 es una letra.', caso: 'Una sola letra' },
	'dec.baja': { t: 'El bit que toca es {bit}: se baja por la {lado}.', pregunta: QUE_TOCA },
	'dec.letra': {
		t: 'Hemos llegado a una hoja: se escribe {letra} y se vuelve a la raíz.',
		porque: 'De una hoja no se puede seguir bajando, así que el código ha terminado. Por eso no hacen falta separadores entre las letras.',
		pregunta: QUE_TOCA
	},
	'dec.una': { t: 'Se escribe una {letra} por cada 0.' },
	'dec.noVale': { t: 'Aquí hay un 1 y ningún código lo usa: estos bits no se escribieron con este árbol.', caso: 'Bit sin salida' },
	'dec.medias': {
		t: 'Se han acabado los bits a mitad de camino. Desde aquí aún se podría llegar a varias letras: {letras}.',
		caso: 'Faltan bits'
	},
	'dec.fin': { t: 'No quedan bits y acabamos de terminar una letra. El mensaje es {mensaje}.' }
};
