const queToca = { t: 'Llega {signo} y en la cima de la pila espera {cima}. ¿Qué toca?', opciones: ['Sale {cima}', 'Se apila {signo} encima'] };

export default {
	'larga': { t: 'La expresión tiene {cuantos} símbolos y en la cinta caben {maximo}. Escribe una más corta.' },

	// ---- Hacer una cuenta ----
	'cuenta.resultado': { t: '{izq} {signo} {der} da {resultado}. El resultado entra en la pila de números, como uno más.' },
	'cuenta.redondeado': {
		t: '{izq} {signo} {der} da {resultado}, redondeado. Entra en la pila de números, como uno más.',
		porque: 'Se redondea solo lo que se ve. En la pila se guarda el valor exacto, para que las cuentas siguientes no arrastren el error.'
	},
	'cuenta.justo': {
		t: '{izq} {signo} {der} da {resultado} justo: se calcula con el valor exacto, no con el redondeado que se ve. Entra en la pila de números.'
	},
	'cero': {
		t: 'Hay que dividir {izq} entre {der}, y entre cero no se puede dividir. El cálculo se detiene aquí.',
		caso: 'División entre cero',
		porque: 'Dividir 8 entre 2 es buscar qué número por 2 da 8. Entre cero no funciona: cualquier número por cero da cero.'
	},
	'enorme': { t: 'El resultado de {izq} {signo} {der} no cabe en el dibujo: tiene que estar entre −{tope} y {tope}. Prueba con números más pequeños.', caso: 'No cabe' },

	// ---- Evaluar una postfija ----
	'evaluar.inicio': {
		t: 'En la notación postfija, cada signo va detrás de los dos números que opera. Se lee de izquierda a derecha.',
		porque: 'Escrita así, una expresión no necesita paréntesis ni reglas sobre qué va antes: los signos ya están en el orden en que se aplican.'
	},
	'evaluar.numero': { t: '{numero} es un número. Se apila y espera a que llegue su signo.' },
	'evaluar.derecho': {
		t: 'Llega {signo} y necesita dos números. Primero sale el de la cima, {der}, que va a la derecha.',
		porque: 'La pila devuelve antes lo que entró después. De los dos números, {der} fue el último en entrar, así que su sitio en la expresión está más a la derecha.',
		pregunta: { t: 'Llega {signo}. ¿Qué cuenta toca con los números de la pila?' }
	},
	'evaluar.izquierdo': { t: 'Después sale {izq}, que va a la izquierda. La cuenta es {izq} {signo} {der}.' },
	'evaluar.faltan': {
		t: 'Llega {signo} y necesita dos números, pero en la pila {hay}. La expresión está mal escrita.',
		caso: 'Faltan números'
	},
	'evaluar.sobran': {
		t: 'No queda nada por leer y en la pila hay más de un número: {numeros}. Falta algún signo que los una.',
		caso: 'Faltan signos'
	},
	'evaluar.fin': { t: 'No queda nada por leer y en la pila hay un solo número. El resultado {es} {resultado}.' },

	// ---- Lo que está mal escrito ----
	'mal.faltaNumero': {
		t: 'Aquí tocaba un número y llega {simbolo}. La expresión está mal escrita.',
		caso: 'Falta un número',
		porque: 'Cada signo necesita un número a cada lado. Para usar un número negativo, escríbelo como una resta: (0 − 3).'
	},
	'mal.faltaSigno': {
		t: 'Aquí tocaba un signo y llega {simbolo}. La expresión está mal escrita.',
		caso: 'Falta un signo',
		porque: 'Al escribir a mano, 3 (4 + 1) se entiende como una multiplicación. Aquí hay que poner el × para saber qué cuenta es.'
	},
	'mal.acaba': { t: 'La expresión se acaba en {ultimo} y detrás tendría que haber un número.', caso: 'Falta un número' },
	'cierre.sobra': {
		t: 'Llega un paréntesis cerrado y la pila de signos está vacía: nadie lo abrió. Este cierre sobra.',
		caso: 'Sobra un paréntesis'
	},
	'cierre.falta': { t: 'No queda nada por leer, pero en la cima hay un paréntesis abierto. Nadie lo ha cerrado.', caso: 'Falta cerrar' },

	// ---- La pila de signos ----
	'signo.solo': {
		t: 'La pila de signos estaba vacía. {signo} entra y espera: aún no se ha leído lo que va detrás.',
		porque: 'Además, lo que venga después puede ir antes que él. Por eso ningún signo se usa en cuanto llega.'
	},
	'signo.encima': {
		t: '{signo} tiene más prioridad que {cima}, así que se pone encima: saldrá antes.',
		porque: 'Las multiplicaciones y divisiones van antes que las sumas y restas. Al ponerlo encima, la pila lo devolverá primero.',
		pregunta: queToca
	},
	'signo.tope': { t: '{signo} se pone encima del paréntesis abierto. Como hace de tope, no hay que comparar nada.' },
	'abre': {
		t: 'Se abre un paréntesis. Entra en la pila de signos y hace de tope: hasta que se cierre, no sale nada de debajo.',
		porque: 'Lo que va entre paréntesis se resuelve como si fuera una expresión aparte. Hasta que termine, los signos de fuera no cuentan.'
	},

	// ---- De infija a postfija ----
	'convertir.inicio': {
		t: 'Vamos a pasar la expresión a postfija: cada signo quedará detrás de sus dos números. Mientras, los signos esperan en una pila.',
		porque: 'Una postfija se calcula en una sola pasada, sin paréntesis ni prioridades. Por eso muchas máquinas traducen primero las expresiones a esta forma.'
	},
	'convertir.numero': {
		t: '{numero} es un número: pasa directo a la salida.',
		porque: 'Los números nunca cambian de orden al convertir. Lo único que se recoloca son los signos.'
	},
	'convertir.mayor': {
		t: 'Pasa a la salida {cima}, el de la cima: tiene más prioridad que {signo}.',
		porque: 'Si {signo} se pusiera encima, saldría primero y se calcularía antes de tiempo.',
		pregunta: queToca
	},
	'convertir.igual': {
		t: 'Pasa a la salida {cima}, el de la cima: tiene la misma prioridad que {signo} y llegó antes.',
		porque: 'Con la misma prioridad se calcula de izquierda a derecha: 9 − 4 − 2 es 5 − 2, y no 9 − 2.',
		pregunta: queToca
	},
	'convertir.cierra': { t: 'Llega un paréntesis cerrado: salen signos hasta dar con el que lo abrió. {cima} pasa a la salida.' },
	'convertir.pareja': {
		t: 'El paréntesis cerrado encuentra en la cima a su pareja, el que lo abrió. Los dos se descartan: en una postfija no hacen falta.',
		porque: 'Su trabajo era decidir qué signos salían antes, y ya está hecho.'
	},
	'convertir.final': { t: 'No queda nada por leer. Pasa a la salida {cima}, el de la cima.' },
	'convertir.fin': { t: 'La pila está vacía. La expresión, en postfija, es {postfija}.' },

	// ---- Calcular con dos pilas ----
	'calcular.inicio': {
		t: 'Los números esperarán en una pila y los signos en otra, hasta saber qué cuenta va antes.',
		porque: 'Leyendo de izquierda a derecha no se puede calcular sobre la marcha: detrás de un + puede venir un ×, que va antes.'
	},
	'calcular.numero': { t: '{numero} es un número: va a la pila de números.' },
	'calcular.mayor': {
		t: 'Sale {cima}, el de la cima, para hacer su cuenta: tiene más prioridad que {signo}.',
		porque: 'Si {signo} se pusiera encima, saldría primero y se calcularía antes de tiempo.',
		pregunta: queToca
	},
	'calcular.igual': {
		t: 'Sale {cima}, el de la cima, para hacer su cuenta: tiene la misma prioridad que {signo} y llegó antes.',
		porque: 'Con la misma prioridad se calcula de izquierda a derecha: 9 − 4 − 2 es 5 − 2, y no 9 − 2.',
		pregunta: queToca
	},
	'calcular.cierra': { t: 'Llega un paréntesis cerrado: se hacen las cuentas pendientes hasta dar con el que lo abrió. Sale {cima}.' },
	'calcular.numeros': {
		t: 'Salen los dos números de arriba: primero {der}, que va a la derecha, y después {izq}, a la izquierda.',
		porque: 'La pila devuelve antes lo que entró después. De los dos números, {der} fue el último en entrar, así que su sitio en la expresión está más a la derecha.'
	},
	'calcular.pareja': { t: 'El paréntesis cerrado encuentra en la cima a su pareja, el que lo abrió. Lo de dentro ya es un solo número: los dos se descartan.' },
	'calcular.final': { t: 'No queda nada por leer. Sale {cima}, el de la cima, para hacer su cuenta.' },
	'calcular.fin': { t: 'No quedan signos y en la pila hay un solo número. El resultado {es} {resultado}.' }
};
