export default {
	// ---- Las dos casas ----
	'casas.division': {
		t: 'El {m} cabe {veces} {veces|vez|veces} en {clave} y {sobra|sobra|sobran} {sobra}. Lo que sobra es su casa en la tabla A; las veces que cabe, su casa en la B.',
		porque: 'Una clave solo puede estar en una de sus dos casas. Son dos cuentas distintas para que dos claves que coinciden en una tabla se separen en la otra.',
		pregunta: { t: 'Se divide {clave} entre {m}. Lo que sobra es su casa en la A; las veces que cabe, su casa en la B. ¿Cuáles son?' }
	},
	'casas.cuenta': {
		t: 'Hacemos las dos cuentas con {clave}. Su casa es la {a} en la tabla A y la {b} en la B.',
		porque: 'Junto a cada tabla está su cuenta. Si el resultado pasa de {ultima}, se divide entre {m} y vale lo que sobra: así siempre sale una casilla que existe.'
	},

	// ---- Insertar ----
	'insertar.libre': {
		t: '{clave} no está en ninguna de sus dos casas, y la {i} de la A está vacía. Entra ahí.',
		porque: 'Antes de meter una clave se miran sus dos casas, para no guardarla dos veces. No hace falta mirar en ningún otro sitio.'
	},
	'insertar.echa': {
		t: '{clave} no estaba guardada. Entra en la {i} de la A, aunque ya vivía ahí {otra}, que tiene que salir.', caso: 'Desalojo',
		porque: 'De ahí el nombre: la cría del cuco echa del nido a las demás. Quien sale no se pierde, porque le queda su otra casa.',
		pregunta: { t: 'La casa de {clave} en la A es la {i}, y ahí vive {otra}. ¿Qué hace {clave}?', opciones: ['Entra, y {otra} tiene que salir', 'Prueba en la casilla de al lado', 'Se queda fuera'] }
	},
	'insertar.repetida': { t: '{clave} ya está en la {i} de la tabla {tabla}, una de sus dos casas. No se guarda otra vez.' },
	'insertar.llena': {
		t: 'Ya hay {n} claves en {total} casillas, la mitad. En esta práctica las tablas no crecen más, así que {clave} se queda fuera.', caso: 'Sin sitio'
	},
	'otraCasa': {
		t: '{clave} sale de la tabla {de}, así que se va a su casa de la {hacia}: la {i}.',
		porque: 'Siempre se cambia de tabla. En la {de} solo tenía una casa, y se la acaban de quitar.',
		pregunta: { t: '{clave} ha salido de la {de}. El {m} cabe {veces} {veces|vez|veces} en {clave} y {sobra|sobra|sobran} {sobra}. ¿A qué casilla se va?' }
	},
	'mudanza.libre': {
		t: 'La {i} de la {tabla} está vacía: {clave} se queda ahí y la cadena termina, con {n} {n|desalojo|desalojos}.',
		porque: 'Todas las que se han movido siguen en una de sus dos casas, así que se encuentran igual de rápido que antes.'
	},
	'mudanza.echa': { t: '{clave} entra en la {i} de la {tabla} y echa a {otra}. La otra casa de {otra} es la {j} de la {hacia}.', caso: 'Desalojo en cadena' },

	// ---- El tope ----
	'tope.ciclo': {
		t: 'Van {n} desalojos, el tope. Estas {cuantas} claves solo tienen {casillas} casillas entre todas: se echarían unas a otras sin parar.', caso: 'Ciclo',
		porque: 'Las flechas llevan de cada clave a su otra casa, y todas acaban en las mismas casillas. Con estas cuentas sobra una clave, da igual cómo se coloquen.',
		pregunta: { t: 'Van {n} desalojos y {clave} sigue fuera. ¿Qué se hace?', opciones: ['Seguir echando hasta que una quepa', 'Parar y rehacer la tabla', 'Dejar fuera a {clave}'] }
	},
	'tope.largo': {
		t: 'Van {n} desalojos, el tope. No es un ciclo y {clave} acabaría teniendo sitio, pero la regla es parar aquí y rehacer la tabla.', caso: 'Cadena demasiado larga',
		porque: 'Quien inserta solo lleva la cuenta de los desalojos: no sabe si está en un ciclo o en una cadena larga. El tope evita quedarse dando vueltas.'
	},

	// ---- Rehacer ----
	'rehacer.saca': { t: 'Vaciamos las dos tablas. Las {n} claves, contando {nueva}, van a entrar de una en una.' },
	'rehacer.cuentas': {
		t: 'Cambiamos las cuentas. Casa en la A: {reglaA}. Casa en la B: {reglaB}.',
		porque: 'Con las mismas cuentas se podría volver al mismo atasco. Con otras, las claves que coincidían se reparten de otra manera. Si un resultado pasa de {ultima}, se divide entre {m} y vale lo que sobra.'
	},
	'rehacer.entra': { t: '{clave} entra en su casa de la A, la {i}, que estaba vacía.' },
	'rehacer.desaloja': { t: '{clave} entra por su casa de la A, la {i}, que estaba ocupada. {n|Hace|Hacen} falta {n} {n|desalojo|desalojos} para que todas tengan sitio.' },
	'rehacer.falla': {
		t: 'Al meter {clave} se llega al tope de {n} desalojos. Estas cuentas no sirven: hay que probar otras.', caso: 'Otro intento',
		porque: 'Las cuentas nuevas se eligen al azar y pueden salir mal. Con la tabla como mucho a medias, suelen bastar uno o dos intentos.'
	},
	'rehacer.fin': {
		t: 'Las {n} claves están dentro, cada una en una de sus dos casas.',
		porque: 'Rehacer sale caro porque se mueven todas, pero pasa pocas veces si se deja libre al menos la mitad de la tabla.'
	},
	'rehacer.imposible': {
		t: 'Con {m} casillas por tabla no quedan cuentas que den sitio a todas, y aquí no se amplía más. Las tablas vuelven a como estaban, sin {clave}.', caso: 'Sin sitio'
	},

	// ---- Ampliar ----
	'ampliar.mitad': {
		t: 'Ya hay {n} claves en {total} casillas, la mitad. Antes de meter {clave}, hay que ampliar las tablas.', caso: 'Ampliar',
		porque: 'Con más de la mitad ocupada, los ciclos aparecen a menudo y habría que rehacer una y otra vez.',
		pregunta: { t: 'Hay {n} claves en {total} casillas. ¿Puede entrar {clave} sin más?', opciones: ['Sí, queda la mitad libre', 'No, antes hay que ampliar'] }
	},
	'ampliar.sinCuentas': {
		t: 'Con {m} casillas por tabla, ninguna de las cuentas que quedan por probar da sitio a todas. Hay que ampliar.', caso: 'Ampliar',
		porque: 'Algunas claves coinciden en las dos casas con cualquier cuenta mientras se divida entre {m}. Si se juntan tres así, no caben en dos casillas.'
	},
	'ampliar.tablas': {
		t: 'Ahora cada tabla tiene {m} casillas. Se divide entre {m}, así que hay que volver a hacer las cuentas de todas las claves.',
		porque: 'La casa sale de dividir entre el número de casillas. Si ese número cambia, no se pueden dejar donde estaban. Volvemos a las cuentas del principio.'
	},

	// ---- Buscar ----
	'buscar.enA': { t: 'En la {i} de la A está {clave}. Encontrada a la primera.' },
	'buscar.enB': {
		t: 'En la {i} de la B está {clave}. Encontrada, y nunca hay que mirar más de dos casillas.',
		porque: 'Por muchas claves que haya, siempre son dos casillas como mucho. Esa es la gran ventaja de esta tabla.'
	},
	'buscar.otraA': { t: 'En la {i} de la A está {otra}, no {clave}. Queda por mirar su casa de la B, la {j}.' },
	'buscar.vaciaA': {
		t: 'La {i} de la A está vacía, pero {clave} puede estar en su casa de la B. Hay que mirar la {j}.',
		porque: 'La clave pudo mudarse a la B porque otra la echó, y esa otra pudo borrarse después. Una casilla vacía en la A no demuestra nada.',
		pregunta: { t: 'Miramos la {i} de la A, y está vacía. ¿Qué toca con {clave}?', opciones: ['Terminar: no está', 'Mirar su casa de la B'] }
	},
	'buscar.otraB': { t: 'En la {i} de la B está {otra}. Tampoco es {clave}.' },
	'buscar.vaciaB': { t: 'La {i} de la B está vacía. Ahí tampoco está {clave}.' },
	'buscar.no': {
		t: '{clave} no está: no puede vivir en ningún otro sitio. Han bastado dos casillas para saberlo.',
		pregunta: { t: '{clave} no está en ninguna de sus dos casas. ¿Qué toca?', opciones: ['Terminar: no está', 'Mirar las casillas de al lado', 'Mirar las dos tablas enteras'] }
	},

	// ---- Eliminar ----
	'eliminar.esta': { t: '{clave} está en la {i} de la {tabla}. La sacamos.' },
	'eliminar.fin': {
		t: 'La {i} de la {tabla} queda vacía, sin ninguna marca. Quitar {clave} no estorba a la búsqueda de otras claves.',
		porque: 'Aquí ninguna búsqueda pasa por una casilla para llegar a otra. Por eso no hace falta dejar una señal de que hubo una clave, como en el hash abierto.',
		pregunta: { t: '¿Cómo queda la casilla {i} de la {tabla} al sacar {clave}?', opciones: ['Vacía, sin más', 'Con una marca de que hubo una clave', 'Con la clave de la casilla de al lado'] }
	},
	'vaciar': { t: 'Se vacían las dos tablas. Su tamaño y sus cuentas no cambian.' }
};
