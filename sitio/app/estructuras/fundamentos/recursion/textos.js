const QUE_HACE = { t: 'Está en marcha la llamada de {n}. ¿Qué hace?', opciones: ['Pide el factorial de {menos}', 'Responde ella sola'] };
const OTRA_VEZ = { t: '{f} necesita también {b}, que ya se calculó antes. ¿Qué pasará?', opciones: ['Se calcula otra vez desde cero', 'Se aprovecha el resultado de antes'] };
const COMO_SIGUE = {
	t: 'Lo que había pedido el encargo de {discos} ya está hecho. ¿Cómo sigue ahora?',
	opciones: ['Empieza otra vez por el principio', 'Mueve el disco {n}', 'Él también ha terminado']
};
const SE_PUEDE = { t: 'Queremos llevar el disco {d} del poste {de} al {a}, donde arriba está el {otro}. ¿Se puede?', opciones: ['Sí', 'No'] };

export default {
	// ---- Factorial --------------------------------------------------------------
	'factorial.pide': {
		t: 'Se pide el factorial de {n}: multiplicar {n} por todos los números anteriores, hasta el 1. Esta llamada ocupa un marco, la ficha donde lleva su cuenta.',
		porque: 'Una llamada es pedir que se haga una tarea. Cada una necesita su propio marco, porque puede haber varias a medias y cada cual tiene sus números.'
	},
	'factorial.pidePoco': {
		t: 'Se pide el factorial de {n}. Esta llamada ocupa un marco, la ficha donde lleva su cuenta.',
		porque: 'El factorial de un número se obtiene multiplicándolo por todos los anteriores, hasta el 1. Con un número tan bajo no hay nada que multiplicar.'
	},
	'factorial.encarga': {
		t: 'Para acabar la cuenta de {n} hace falta el factorial de {menos}. La llamada de {n} queda en pausa y encima se apila la de {menos}.',
		porque: 'Esto es la recursión: una tarea que se encarga a sí misma una versión más pequeña. El factorial de {n} es {n} por el factorial de {menos}.',
		pregunta: QUE_HACE
	},
	'factorial.base': {
		t: 'El factorial de 1 es 1: se sabe sin pedir nada. Es el caso base, el que pone fin a las llamadas.',
		porque: 'La pila ya no crece más. Ahora cada llamada irá recibiendo lo que esperaba, empezando por la última que se hizo.',
		pregunta: QUE_HACE
	},
	'factorial.cero': {
		t: 'El factorial de 0 se sabe sin pedir nada: vale 1. Es un caso base, como el 1.',
		porque: 'Es un acuerdo, para que las cuentas cuadren: el factorial de 1 es 1 por el factorial de 0, y tiene que dar 1.'
	},
	'factorial.entrega': {
		t: 'La llamada de {menos} ha terminado. Su marco se quita y su resultado, {r}, baja al hueco que lo esperaba en la de {n}.',
		porque: 'La de {n} no se había perdido: estaba en pausa justo debajo, con su cuenta a medias. Se quita siempre el último marco que se puso.',
		pregunta: { t: 'La llamada de {menos} ya tiene su resultado, {r}. ¿Qué pasa ahora?', opciones: ['La de {n} sigue por donde se quedó', 'La de {n} vuelve a empezar', 'Se acaba todo: la respuesta es {r}'] }
	},
	'factorial.multiplica': {
		t: 'La llamada de {n} sigue por donde se quedó y multiplica: {n} × {r} = {resultado}. Ya tiene su resultado.',
		porque: 'Puede seguir porque su marco guardaba el {n} y lo que faltaba por hacer. Volver no es deshacer: es terminar lo pendiente.',
		pregunta: { t: 'La llamada de {n} acaba de recibir {r}. ¿Cuál será su resultado?' }
	},
	'factorial.fin': { t: 'Se quita el último marco y sale la respuesta: {resultado}. Altura máxima de la pila: {altura}, un marco por llamada.' },

	'desborda': {
		t: 'La llamada de {n} pide el factorial de {menos}, pero su marco ya no cabe. En esta pila solo entran {tope}.', caso: 'Desbordamiento de pila',
		porque: 'La memoria reservada para la pila tiene un límite. En un ordenador caben miles de marcos, pero también se acaban.',
		pregunta: { t: 'La pila está llena y la llamada de {n} tiene que pedir el factorial de {menos}. ¿Qué pasará?', opciones: ['Se quita el marco de abajo para hacer sitio', 'No cabe otro marco', 'La de {n} responde ella sola'] }
	},
	'desborda.grande': {
		t: 'El programa se para y se pierde lo que estaba a medias. Había un caso base, pero para llegar hacían falta {marcos} marcos y solo caben {tope}.', caso: 'Desbordamiento de pila',
		porque: 'Pasa cuando se usa recursión con un problema demasiado grande. Con un bucle, el mismo cálculo ocupa un solo marco.'
	},
	'desborda.sinBase': {
		t: 'El programa se para y se pierde lo que estaba a medias. Sin caso base no hay pila que baste, por grande que sea.', caso: 'Desbordamiento de pila',
		porque: 'Ninguna llamada llegó a terminar: todas esperaban a la siguiente. Es el fallo más común al escribir una tarea recursiva.'
	},

	'sinBase.pide': { t: 'Se pide el factorial de {n}, pero esta vez se ha olvidado el caso base: nadie ha dicho que al llegar a 1 hay que parar.' },
	'sinBase.encarga': { t: 'La llamada de {n} queda en pausa y pide el factorial de {menos}. Hasta aquí, todo como siempre.' },
	'sinBase.pasa': {
		t: 'Aquí tocaba responder 1. Como nadie lo ha dicho, la llamada de {n} hace lo mismo que las demás: pide el factorial de {menos}.',
		pregunta: { t: 'Está en marcha la llamada de {n}, y se ha olvidado el caso base. ¿Qué hace?', opciones: ['Responde 1', 'Pide el factorial de {menos}'] }
	},
	'sinBase.baja': { t: 'La llamada de {n} pide el factorial de {menos}. Los números siguen bajando y nada los detiene.' },

	'bucle.pide': {
		t: 'El factorial de {n}, esta vez sin hacer más llamadas. Un solo marco apunta lo que lleva multiplicado, y empieza por el 1.',
		porque: 'A esto se le llama bucle: repetir un paso cambiando el número, en vez de encargar el resto a otra llamada.'
	},
	'bucle.vuelta': { t: 'Toca el {i}: {antes} × {i} = {ahora}. El {ahora} sustituye al {antes}, que ya no hace falta.' },
	'bucle.fin': {
		t: 'El factorial de {n} es {resultado}. Ha bastado un marco de principio a fin.',
		porque: 'Como no quedan cuentas a medias, no hay nada que apilar. La recursión suele ser más fácil de pensar; el bucle ocupa menos.'
	},

	// ---- Fibonacci --------------------------------------------------------------
	'fib.pide': {
		t: 'Queremos {f}, el número del puesto {n} en la serie 0, 1, 1, 2, 3, 5, 8… contando los puestos desde el 0. Tras los dos primeros, cada número es la suma de los dos anteriores.',
		porque: 'El árbol apunta cada llamada debajo de la que la pidió. En la pila, cada llamada a medias ocupa un marco: la ficha con sus sumandos. El camino más grueso del árbol es lo que hay en la pila.'
	},
	'memo.pide': {
		t: 'Queremos {f}, el número del puesto {n} en la serie 0, 1, 1, 2, 3, 5, 8… Esta vez hay un cuaderno al lado: cada resultado que se calcule quedará apuntado.',
		porque: 'Los puestos se cuentan desde el 0 y cada número es la suma de los dos anteriores. El cuaderno tiene una casilla por puesto. Faltan el 0 y el 1 porque sus valores ya se saben.'
	},
	'fib.encarga': {
		t: '{f} es {a} más {b}. Primero pide {a} y queda en pausa; {b} tendrá que esperar.',
		porque: 'Las llamadas van de una en una. El marco de {f} recuerda que todavía le falta {b}.',
		pregunta: { t: '{f} es la suma de {a} y {b}. ¿Cómo los pide?', opciones: ['Los dos a la vez', 'Primero {a}; {b} tendrá que esperar'] }
	},
	'fib.base': {
		t: '{f} es {a} más {b}. Pide primero {a}, que es un caso base: vale 1 y no tiene que pedir nada.',
		porque: 'Los dos primeros números de la serie, 0 y 1, se saben de antemano. Ahí se detienen las llamadas.'
	},
	'fib.soloBase': { t: '{f} es un caso base: vale {v}, y se sabe sin sumar nada.' },
	'fib.primero': {
		t: '{a} ha terminado: su marco se quita y entrega {v}. {f} lo guarda y ve que aún le falta {b}.',
		porque: 'Si el {v} no se guardara en el marco de {f}, se perdería mientras se calcula {b}.',
		pregunta: { t: '{a} acaba de terminar y vale {v}. ¿Qué hace {f} con ese resultado?', opciones: ['Lo guarda y pide lo que le falta', 'Lo da por bueno y termina', 'Vuelve a empezar'] }
	},
	'fib.otroBase': { t: '{f} pide ahora {b}, que es un caso base: vale {v}.' },
	'fib.suma': { t: '{b} entrega {y}. Con los dos números en su marco, {f} ya puede sumar: {x} + {y} = {v}.' },
	'fib.repite': {
		t: '{f} pide ahora {b}. Ya se calculó antes, pero nadie guardó el resultado: hay que hacerlo otra vez entero.',
		porque: 'Al terminar una llamada, su marco se quita con todo lo que tenía. Nadie más puede consultar lo que calculó.',
		pregunta: OTRA_VEZ
	},
	'fib.repetido': { t: 'Se hacen las mismas {llamadas} llamadas de la otra vez, solo para volver a obtener {v}.', caso: 'Trabajo repetido' },
	'fib.fin': {
		t: '{f} es {v}. Llamadas en total: {llamadas}. De ellas, {repetidas} solo repetían cuentas ya hechas.',
		porque: 'Cuanto más lejos está el puesto, más se repite. Para el puesto 30 harían falta más de dos millones y medio de llamadas. Con un cuaderno bastan 59.'
	},
	'fib.finPoco': { t: '{f} es {v}. Llamadas en total: {llamadas}. Con un puesto tan bajo no ha dado tiempo a repetir nada.' },

	'memo.apunta': {
		t: 'Antes de quitar su marco, {f} apunta el resultado en el cuaderno: {v}.',
		porque: 'El marco desaparece al terminar la llamada; el cuaderno, no. Por eso lo apuntado sirve después a cualquiera.'
	},
	'memo.mira': {
		t: '{f} pide ahora {b}. Está en el cuaderno: vale {v}, y no hay que calcular nada.',
		porque: 'Es una llamada que responde al momento, como un caso base. Todo lo que habría colgado de ella se ahorra.',
		pregunta: OTRA_VEZ
	},
	'memo.fin': {
		t: '{f} es {v}. Llamadas en total: {llamadas}. Sin cuaderno habrían sido {sin}.',
		porque: 'Cada puesto se calcula una sola vez. A esta forma de guardar resultados se la conoce como memoización.'
	},
	'memo.finPoco': { t: '{f} es {v}. Llamadas en total: {llamadas}, las mismas que sin cuaderno: aún no había nada que repetir.' },

	// ---- Torres de Hanói --------------------------------------------------------
	'reiniciar': { t: 'La torre está entera en el poste A, lista para empezar. Discos: {n}.' },
	'hanoi.desdeA': { t: 'Para resolverlo desde el principio, la torre vuelve entera al poste A.' },
	'hanoi.inicio': {
		t: 'Encargo: llevar {discos} del poste A al C, de uno en uno y sin poner nunca uno sobre otro más pequeño.',
		porque: 'El encargo ocupa un marco en la pila: la ficha donde se apunta qué hay que hacer y por dónde se va.'
	},
	'hanoi.despeja': {
		t: 'El disco {n} no puede salir con algo encima. Antes hay que llevar {discos} al poste {hasta}: el mismo problema, más pequeño.',
		porque: 'El encargo anterior se reparte en tres partes y queda en pausa. Su marco las guarda, con la que toca en azul. El nuevo se resuelve igual, sin pensar en los demás.',
		pregunta: { t: 'Hay que llevar el disco {n}, con lo que tiene encima, del poste {de} al {a}. ¿Qué es lo primero?', opciones: ['Mover ya el disco {n}', 'Llevar lo de encima al {hasta}', 'Llevar lo de encima al {a}'] }
	},
	'hanoi.monta': {
		t: 'El disco {n} ya está en el poste {hasta}. Falta volver a ponerle encima lo que llevaba: {discos}, del {desde} al {hasta}.',
		porque: 'Otra vez el mismo problema con un disco menos. El disco {n} no estorba: al ser mayor, cualquiera puede ir encima.'
	},
	'hanoi.base': {
		t: 'Un encargo de un solo disco no necesita ayuda: el {d} pasa del poste {de} al {a}.', caso: 'Caso base',
		porque: 'Es el encargo más pequeño, el que se hace sin pedir nada. Gracias a él, los demás pueden terminar.'
	},
	'hanoi.mueve': { t: 'Ya no tiene nada encima: el disco {d} pasa del poste {de} al {a}.' },
	'hanoi.vuelveMueve': {
		t: 'Ese encargo está hecho y su marco se quita. El de {discos} sigue por donde iba: le toca mover el disco {n}.',
		porque: 'El marco que estaba debajo guardaba por qué parte iba. Sin ese apunte no se sabría cómo seguir.',
		pregunta: COMO_SIGUE
	},
	'hanoi.vuelveAcaba': { t: 'Ese encargo está hecho y su marco se quita. Al de {discos} ya no le queda ninguna parte: también ha terminado.', pregunta: COMO_SIGUE },
	'hanoi.vuelvenMueve': { t: 'Los encargos de 1 y de 2 discos están hechos y sus marcos se quitan. El de {discos} sigue por donde iba: le toca mover el disco {n}.', pregunta: COMO_SIGUE },
	'hanoi.vuelvenAcaba': { t: 'Los encargos de 1 y de 2 discos están hechos y sus marcos se quitan. Al de {discos} ya no le queda ninguna parte: también ha terminado.', pregunta: COMO_SIGUE },
	'igual.aparta': {
		t: 'Llevar 2 discos ya se ha visto. Se hace igual, con otros postes: primero se aparta el {d}, del {de} al {a}.',
		porque: 'Cada encargo sigue ocupando su marco, como siempre. Solo se cuenta más deprisa para no repetir lo mismo.'
	},
	'igual.mueve': { t: 'El encargo de 1 disco está hecho y su marco se quita. Ya puede pasar el disco {d}, del {de} al {a}.' },
	'igual.monta': { t: 'Y otro encargo de 1 disco lo vuelve a poner encima: el {d} pasa del {de} al {a}.' },
	'corto.inicio': {
		t: 'Hay que llevar {discos} del poste A al C, de uno en uno y sin poner nunca uno sobre otro más pequeño. Vamos a ver solo los movimientos.',
		porque: 'Por debajo trabaja la misma pila de llamadas que en Resolver. Aquí no se dibuja, para fijarse en los discos.'
	},
	'corto.primero': {
		t: 'Movimiento 1 de {total}: el disco {d} pasa del poste {de} al {a}. De él dependen los demás: así, el {n} encontrará libre el poste C cuando le toque.',
		porque: 'Se razona desde el mayor: el {n} va al C, luego el siguiente tiene que esperar en el B, el que va después en el C, y así, alternando, hasta el 1.',
		pregunta: { t: 'La torre va al poste C y solo se puede mover el disco {d}. ¿Adónde conviene llevarlo?', opciones: ['Al poste B', 'Al poste C'] }
	},
	'corto.despeja': {
		t: 'Movimiento {k} de {total}: el disco {d} pasa del poste {de} al {a}. Todavía se está apartando lo que el {n} tenía encima.',
		porque: 'El {n} no puede salir con algo encima. Apartarlo es el mismo problema con un disco menos.'
	},
	'corto.mayor': {
		t: 'Movimiento {k} de {total}, justo el del centro: el disco {d}, el mayor, pasa del poste {de} al {a}. Ya no se moverá más.',
		porque: 'El disco mayor se mueve una sola vez. Todo lo de antes era para dejarle el camino libre.'
	},
	'corto.monta': { t: 'Movimiento {k} de {total}: el disco {d} pasa del poste {de} al {a}. Se está volviendo a montar la torre sobre el {n}.' },
	'corto.fin': {
		t: 'Torre completa en el poste C. Despejar: {encima}. Mover el {n}: 1. Volver a montar: {encima}. Movimientos en total: {movimientos}, los mínimos posibles.',
		porque: 'Cada disco que se añade dobla los movimientos y suma uno, porque hay que llevar dos veces la torre de antes.'
	},
	'hanoi.fin': {
		t: 'La torre está completa en el poste C y la pila, vacía. Movimientos: {movimientos}, los mínimos posibles.',
		porque: 'Mover el disco {n} obliga a quitar lo de encima y a volver a ponerlo: {encima} + 1 + {encima} = {movimientos}. Cada disco que se añade dobla el trabajo y suma uno.'
	},
	'hanoi.finUno': { t: 'El disco está en el poste C y la pila, vacía. Con un solo disco basta un movimiento.' },

	'mover.va': { t: 'El disco {d} pasa del poste {de} al {a}. Como estaba vacío, cabía cualquiera.' },
	'mover.encima': { t: 'El disco {d} pasa del poste {de} al {a}. Cabe porque el {otro}, que estaba arriba, es mayor.', pregunta: SE_PUEDE },
	'mover.noCabe': { t: 'El disco {d} no puede ir al poste {a}: quedaría sobre el {otro}, que es más pequeño. Se queda donde está.', pregunta: SE_PUEDE },
	'mover.vacio': { t: 'En el poste {de} no hay ningún disco que mover.' },
	'mover.mismo': { t: 'El poste de salida y el de llegada son el mismo: no hay nada que mover.' },
	'mover.listo': { t: 'Torre completa en el poste C. Movimientos: {movimientos}. Se puede hacer con {minimo}.' },
	'mover.perfecto': { t: 'Torre completa en el poste C con los mínimos movimientos posibles: {movimientos}.' },

	'pista.mayor': { t: 'Lo primero es fijarse en el disco más grande que falta por colocar. Es el {d}, y tiene que ir al poste {a}.' },
	'pista.antes': {
		t: 'Para mover el {grande}, todo lo más pequeño tiene que esperar en el poste {a}. El {d} aún no está allí, así que llevarlo va antes.',
		porque: 'El {grande} necesita salir sin nada encima y llegar a un poste donde no haya ninguno menor. Solo queda otro poste donde puedan esperar.'
	},
	'pista.ahora': { t: 'El {d} no tiene nada encima y en el poste {a} cabe. Ese es el movimiento que toca: del {de} al {a}.' },
	'pista.nada': { t: 'La torre ya está completa en el poste C: no queda nada que mover.' }
};
