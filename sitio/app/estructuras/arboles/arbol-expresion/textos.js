const queToca = { t: 'Llega {signo} y en la cima de los operadores espera {cima}. ¿Qué toca?', opciones: ['Sale {cima}', 'Se apila {signo} encima'] };
const parentesis = { t: '{hijo} es hijo {lado} de {padre}. ¿Hay que encerrar entre paréntesis lo que cuelga de {hijo}?', opciones: ['Sí', 'No'] };

const POSTFIJA_AL_REVES = 'La pila devuelve antes lo que entró después. {der} entró el último, así que en la expresión estaba más a la derecha.';
const SE_GUARDA_EXACTO = 'Se redondea solo lo que se ve. Por dentro se guarda el valor exacto, para que el error no crezca en las cuentas siguientes.';

export default {
	'larga': { t: 'La expresión tiene {cuantos} símbolos y aquí caben {maximo}. Escribe una más corta.' },
	'sinArbol': { t: 'No hay ningún árbol terminado. Construye uno con una expresión bien escrita.' },

	// ---- Construir ----
	'postfija.inicio': {
		t: 'En la notación postfija cada operador, que es un signo, va detrás de lo que opera. Se lee de izquierda a derecha.',
		porque: 'Un árbol grande se monta con árboles pequeños ya hechos. Mientras no llega el operador que los une, esperan en una pila.'
	},
	'infija.inicio': {
		t: 'Aquí hay dos pilas: en una esperan los operadores, que son los signos; en la otra, los árboles ya montados.',
		porque: 'Un operador no se puede montar al leerlo: falta lo que va a su derecha, y puede que detrás venga otro que deba hacerse antes.'
	},
	'hoja': {
		t: 'Leemos {hoja}, un operando: un valor con el que se opera. Será una hoja, un nodo sin hijos, y entra en la pila de árboles.',
		porque: 'Una hoja sola ya es un árbol, el más pequeño que hay. Por eso puede esperar en la pila junto a otros más grandes.'
	},
	'hoja.otra': { t: 'Leemos {hoja}, otro operando. Es una hoja más, y entra en la pila de árboles.' },
	'toma.derecho': {
		t: 'Llega {signo}, que une dos árboles. Primero sale de la pila el de la cima, {der}: será su hijo derecho.',
		porque: POSTFIJA_AL_REVES,
		pregunta: { t: 'Llega {signo} y necesita dos hijos. El primero que sale de la pila es el de la cima, {der}. ¿Qué hijo será?', opciones: ['El izquierdo', 'El derecho'] }
	},
	'toma.izquierdo': { t: 'Después sale {izq}, que será el hijo izquierdo de {signo}.' },
	'toma.dos': {
		t: 'De la pila de árboles salen dos: primero {der}, que será el hijo derecho de {signo}, y después {izq}, el izquierdo.',
		porque: POSTFIJA_AL_REVES
	},
	'toma.unico': {
		t: '{signo} cambia el signo de un solo valor. Le basta un hijo: el árbol de la cima, {hijo}.',
		porque: 'En la expresión de siempre se escribe con el mismo guion que la resta. Aquí es ~ para no confundirlos: la resta tiene dos hijos y este, uno.'
	},
	'apila': { t: 'Con {signo} como raíz, todo esto ya es un solo árbol. Entra en la pila de árboles.' },
	'fin': {
		t: 'No queda nada por leer y en la pila hay un solo árbol: el de toda la expresión. Su raíz, {raiz}, es la última cuenta que se hará.',
		porque: 'Cada operador se calcula después de los que cuelgan de él. Los paréntesis y las prioridades ya no hacen falta: los sustituye la forma del árbol.'
	},
	'fin.hoja': { t: 'No queda nada por leer. La expresión no tiene operadores, y su árbol es una sola hoja: {raiz}.' },

	// ---- Mal escritas ----
	'faltan': { t: 'Llega {signo}, que necesita {necesita} {necesita|árbol|árboles}, y en la pila {hay|solo hay uno|no hay ninguno}. La expresión está mal escrita.', caso: 'Faltan operandos' },
	'sobran': {
		t: 'No queda nada por leer y en la pila hay {n} árboles sueltos. Falta algún operador que los una.', caso: 'Faltan operadores',
		porque: 'Cada operador de dos hijos convierte dos árboles en uno. Una expresión bien escrita acaba siempre con un árbol, ni más ni menos.'
	},
	'mal.faltaOperando': { t: 'Aquí tocaba un número o una letra y llega {simbolo}. La expresión está mal escrita.', caso: 'Falta un operando' },
	'mal.faltaOperador': {
		t: 'Aquí tocaba un operador y llega {simbolo}. La expresión está mal escrita.', caso: 'Falta un operador',
		porque: 'A mano se escribe 2a y se entiende que es una multiplicación. Aquí hay que poner el ×.'
	},
	'mal.acaba': { t: 'La expresión se acaba en {ultimo}, y detrás tendría que haber un número o una letra.', caso: 'Falta un operando' },
	'cierre.sobra': { t: 'Se cierra un paréntesis, pero en la pila de operadores no queda ninguno abierto. Este cierre sobra.', caso: 'Sobra un paréntesis' },
	'cierre.falta': { t: 'No queda nada por leer, pero en la pila de operadores sigue un paréntesis abierto. Nadie lo ha cerrado.', caso: 'Falta cerrar' },

	// ---- Operadores que esperan ----
	'espera.solo': { t: 'No hay ningún operador esperando. {signo} entra en su pila hasta que se lea lo que va a su derecha.' },
	'espera.encima': {
		t: '{signo} tiene más prioridad que {cima}: se calcula antes, aunque venga detrás. Se pone encima, y así saldrá antes.',
		porque: 'El que sale antes se monta antes, y en el árbol quedará colgando del otro. Lo que cuelga de un operador se calcula antes que él.',
		pregunta: queToca
	},
	'espera.potencia': {
		t: '{signo} llega con otra potencia en la cima. Las potencias seguidas se agrupan por la derecha: se pone encima y saldrá antes.', caso: 'Potencias seguidas',
		porque: 'Es una costumbre de las matemáticas: 2 ^ 3 ^ 2 es 2 ^ 9, no 8 ^ 2. Los demás operadores se agrupan por la izquierda.',
		pregunta: queToca
	},
	'espera.tope': { t: '{signo} se pone encima del paréntesis abierto, que hace de tope. No hay que compararlo con nadie.' },
	'espera.cambio': {
		t: 'Este guion no resta, porque justo delante no hay ningún valor. Cambia el signo de lo que viene detrás. Lo apuntamos como {signo}, y espera.', caso: 'Cambio de signo',
		porque: 'No se compara con los que ya esperan: todos necesitan lo que hay a su derecha, y eso empieza justo aquí.'
	},
	'abre': {
		t: 'Se abre un paréntesis. Entra en la pila de operadores y hace de tope: hasta que se cierre, no sale nada de debajo.',
		porque: 'Lo de dentro se monta como si fuera una expresión aparte. Los operadores de fuera tienen que esperar a que termine.'
	},
	'sale.mayor': {
		t: '{cima} tiene más prioridad que {signo}, así que va antes. Sale de su pila y se monta ya.',
		porque: 'Si {signo} se pusiera encima, se montaría primero y se quedaría con un operando que es de {cima}.',
		pregunta: queToca
	},
	'sale.igual': {
		t: '{cima} y {signo} tienen la misma prioridad. Va antes el de la izquierda, así que {cima} sale de su pila y se monta ya.',
		porque: 'Con la misma prioridad se calcula de izquierda a derecha: 9 − 4 − 2 es 5 − 2, y no 9 − 2.',
		pregunta: queToca
	},
	'sale.cierra': { t: 'Se cierra un paréntesis: hay que montar todo lo de dentro. Sale {cima}, el operador de la cima.' },
	'sale.final': { t: 'No queda nada por leer, así que {cima} ya no tiene que esperar a nadie. Sale de su pila.' },
	'pareja': {
		t: 'El cierre encuentra en la cima al paréntesis que se abrió. Los dos se descartan: lo de dentro ya es un solo árbol.',
		porque: 'Los paréntesis solo sirven para decir qué va antes. En el árbol eso se ve en la forma, así que no aparecen.'
	},

	// ---- Dar valores y evaluar ----
	'asignar': { t: 'Ahora {variable} vale {valor}. El árbol sigue igual: sirve para cualquier valor que le demos.' },
	'asignar.noEsta': { t: 'En esta expresión no aparece {variable}, así que no hay ninguna hoja a la que dar valor.' },
	'evaluar.sinValor': { t: 'Todavía no se puede calcular: falta el valor de {letras}. Con «Dar valor» se {n|le|les} pone uno.' },
	'evaluar.hoja': { t: 'El árbol es una sola hoja. Su valor, {resultado}, es el de toda la expresión.' },
	'evaluar.inicio': {
		t: 'Un operador se calcula cuando todos sus hijos tienen valor, y de momento solo lo tienen las hojas. Empezamos por {signo}.',
		porque: 'Se recorre el árbol en postorden: primero los hijos y después el nodo. Así, al llegar a un operador, lo que necesita ya está listo.',
		pregunta: { t: 'Un operador se calcula cuando todos sus hijos tienen valor, y ahora solo lo tienen las hojas. ¿Cuál se puede calcular ya?' }
	},
	'evaluar.cuenta': {
		t: 'Los dos hijos de {signo} ya tienen valor. Se calcula {cuenta}, que da {resultado}.',
		porque: 'El valor del hijo izquierdo va delante y el del derecho, detrás. El resultado queda junto a {signo}, para quien lo necesite más arriba.',
		pregunta: { t: 'Los dos hijos de {signo} ya tienen valor. ¿Qué cuenta toca?' }
	},
	'evaluar.redondeado': { t: 'Los dos hijos de {signo} ya tienen valor. Se calcula {cuenta}, que da {resultado}, redondeado.', porque: SE_GUARDA_EXACTO },
	'evaluar.justo': { t: 'Se calcula {cuenta}, que da {resultado} justo: se usan los valores exactos, no los redondeados que se ven.' },
	'evaluar.unico': { t: '{signo} tiene un solo hijo, que vale {antes}. Le cambia el signo y da {resultado}.' },
	'evaluar.cero': {
		t: 'Toca {cuenta}, y eso obliga a dividir entre cero. No se puede: la evaluación se detiene en {signo}.', caso: 'División entre cero',
		porque: 'El árbol está bien construido. Que una cuenta no se pueda hacer solo se descubre al calcularla. Un exponente negativo también divide: 2 ^ (−1) es 1 ÷ 2.'
	},
	'evaluar.potencia': { t: 'Toca {cuenta}. Aquí solo se calculan potencias con exponente entero: la evaluación se detiene en {signo}.', caso: 'Exponente con decimales' },
	'evaluar.enorme': { t: 'El resultado de {cuenta} tiene demasiadas cifras para este dibujo. Prueba con otros números.', caso: 'No cabe' },
	'evaluar.fin': { t: 'Ya tiene valor la raíz, {raiz}. La expresión entera vale {resultado}.' },
	'evaluar.fin.redondeado': { t: 'Ya tiene valor la raíz, {raiz}. La expresión entera vale {resultado}, redondeado.', porque: SE_GUARDA_EXACTO },

	// ---- Las tres notaciones ----
	'notas.prefija': {
		t: 'Prefija: cada operador se escribe antes que sus hijos. Es el árbol leído en preorden.',
		porque: 'También se llama notación polaca. Se lee como una orden: «suma esto y esto».'
	},
	'notas.postfija': {
		t: 'Postfija: cada operador se escribe después de sus hijos. Es el árbol leído en postorden.',
		porque: 'También se llama notación polaca inversa. Los operadores quedan en un orden en el que ya se pueden calcular.'
	},
	'notas.infija': { t: 'Infija: el operador se escribe entre sus dos hijos o, si solo tiene uno, delante. Es el árbol leído en inorden.' },
	'notas.infija.parentesis': {
		t: 'Infija: cada operador, entre sus dos hijos o, si solo tiene uno, delante. De momento, sin paréntesis: hay que mirar si hacen falta.',
		porque: 'Es el árbol leído en inorden. Sin paréntesis, dos árboles distintos pueden dar los mismos símbolos en el mismo orden.'
	},
	'notas.menor': { t: '{hijo} tiene menos prioridad que {padre}, su padre. Sin paréntesis se haría después, así que hacen falta.', pregunta: parentesis },
	'notas.igual': {
		t: '{hijo} es hijo {lado} de {padre}, con la misma prioridad. Sin paréntesis se empezaría por la {primero}, así que hacen falta.', pregunta: parentesis,
		porque: 'Con las sumas el resultado no cambiaría, pero el árbol sí. Con las restas cambian los dos: 9 − (4 − 2) es 7, y 9 − 4 − 2 es 3.'
	},
	'notas.signos': { t: 'Lo que cuelga de {hijo} empieza por un cambio de signo. Pegado a {padre} quedarían dos signos seguidos: se ponen paréntesis.' },
	'notas.libre': { t: '{hijo} tiene más prioridad que {padre}, su padre. Ya se hace antes, sin necesidad de paréntesis.', pregunta: parentesis },
	'notas.libre.igual': { t: '{hijo} es hijo {lado} de {padre}, con la misma prioridad. Ya se empieza por la {primero}: no hacen falta paréntesis.', pregunta: parentesis },
	'notas.fin': {
		t: 'Son tres maneras de escribir el mismo árbol. La prefija y la postfija nunca necesitan paréntesis.',
		porque: 'En ellas basta con saber cuántos hijos tiene cada operador. Por eso ~ y − se escriben distinto: con el mismo signo no se sabría.'
	}
};
