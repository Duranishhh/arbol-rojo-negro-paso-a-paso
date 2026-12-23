export default {
	idea: 'Escribe siempre en la memoria y, cuando se llena, la pasa entera y ordenada al disco. Los cambios viejos se limpian después, mezclando.',
	analogia: 'Como una mesa con facturas. Las nuevas se dejan en una bandeja pequeña y ordenada; cuando se llena, pasa entera a una carpeta. De vez en cuando se juntan varias carpetas en una y se tiran las facturas corregidas. Para buscar, primero la bandeja y después las carpetas, de la más reciente a la más antigua.',
	partes: [
		['Memoria', 'Una tabla pequeña y ordenada donde entra todo lo nuevo. Dentro suele ser una lista por saltos o un árbol equilibrado.'],
		['Tramo', 'Una fila de claves ordenadas, escrita de una vez en el disco. Nunca se modifica: solo se lee o, al final, se borra.'],
		['Nivel 0', 'Los tramos recién volcados. Pueden repetir claves entre ellos, así que se miran del más nuevo al más viejo.'],
		['Niveles siguientes', 'Dentro de cada uno no se repiten claves. Aquí tienen un solo tramo y son pequeños. En LevelDB, cada nivel admite diez veces más datos que el anterior y se reparte en muchos ficheros, para no mezclarlo entero cada vez.'],
		['Lápida', 'La marca que dice que una clave está borrada. Tapa las versiones más viejas hasta que una mezcla las elimina.'],
		['Filtro de Bloom', 'Uno por tramo. Dice «seguro que no está» o «puede que esté», y ahorra casi todas las lecturas inútiles.'],
		['Compactación', 'Mezclar varios tramos en uno nuevo y quedarse solo con la última versión de cada clave. Aquí se hace justo antes de volcar, cuando falta sitio, para verlo paso a paso. LevelDB y RocksDB lo hacen en segundo plano, mientras se sigue leyendo y escribiendo.'],
		['Registro', 'Un diario en el disco donde se apunta cada escritura antes de darla por hecha. Si se va la luz, con él se reconstruye la memoria. No aparece en el dibujo.']
	],
	costes: [
		{ operacion: 'Poner o borrar', medio: 'log n amortizado', peor: 'n', porque: 'Casi siempre basta con la memoria. De vez en cuando toca mezclar, y la peor mezcla vuelve a escribirlo todo.' },
		{ operacion: 'Buscar', mejor: 'log n', medio: 'log n', peor: 'log² n', porque: 'Los filtros evitan casi todos los tramos. En el peor caso fallan todos y hay que buscar en cada nivel.' },
		{ operacion: 'Compactar todo', medio: 'n', peor: 'n', porque: 'Cada tramo se lee una vez, de principio a fin.' }
	],
	memoria: 'además de los datos vigentes, guarda por un tiempo versiones viejas y lápidas. Y mientras mezcla necesita sitio para el tramo nuevo sin haber borrado aún los viejos.',
	usos: [
		'Motores de almacenamiento como LevelDB y RocksDB, dos bibliotecas que otros programas llevan dentro. Sobre RocksDB funcionan bases de datos como TiKV o MyRocks.',
		'Bases de datos repartidas entre muchas máquinas, como Cassandra.',
		'Datos que llegan sin parar: mensajes, medidas de sensores, registros de actividad.'
	],
	evitar: [
		'Si se lee mucho más de lo que se escribe, un árbol B+ encuentra cada clave en un solo sitio.',
		'Si hacen falta tiempos muy regulares: una mezcla grande, incluso en segundo plano, compite por el disco con las demás operaciones.'
	],
	errores: [
		'Creer que borrar libera sitio al momento. Primero ocupa más: la lápida se suma a lo que tapa.',
		'Tirar una lápida demasiado pronto. Si más abajo queda una versión vieja, la clave borrada vuelve a aparecer.',
		'Buscar de viejo a nuevo, o seguir bajando después de encontrar una lápida: se daría por bueno un contenido antiguo.',
		'Pensar en un árbol con nodos e hijos. El nombre viene del diseño original, donde cada nivel era un árbol; aquí son filas ordenadas.',
		'Olvidar que cada clave se escribe varias veces: una al volcarla y otra en cada mezcla. Es el precio de escribir deprisa al principio.'
	]
};
