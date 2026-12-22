export default {
	idea: 'Todo lo que se abre tiene que cerrarse, y lo último que se abrió se cierra primero. Una pila recuerda lo que falta por cerrar.',
	analogia: 'Como las cajas que se guardan unas dentro de otras. No se puede tapar la grande con la pequeña todavía abierta dentro.',
	partes: [
		['Apertura', 'Un símbolo que abre: el paréntesis (, el corchete [ o la llave de abrir.'],
		['Cierre', 'El que termina lo que abrió otro. Cada apertura tiene un único cierre que le sirve.'],
		['Pila', 'Las aperturas que aún esperan, con la más reciente en la cima.'],
		['Unión', 'La línea que junta en el dibujo una apertura con su cierre. Nunca se cruzan dos.']
	],
	costes: [
		{ operacion: 'Comprobar un texto', mejor: '1', medio: 'n', peor: 'n', porque: 'Cada símbolo se lee una sola vez, y entra y sale de la pila como mucho una vez. Si hay un error al principio, se para ahí.' }
	],
	memoria: 'una casilla de la pila por cada apertura pendiente. En el peor caso, todo el texto.',
	usos: [
		'Los editores de programas, que marcan el paréntesis que se ha quedado sin pareja.',
		'Los programas que leen fórmulas, páginas web o ficheros de datos: antes de entender el contenido comprueban que todo cierra.',
		'Las hojas de cálculo, cuando avisan de que a una fórmula le falta un paréntesis.'
	],
	evitar: [
		'Si solo hay un tipo de símbolo, sobra la pila. Basta un contador que suba al abrir y baje al cerrar: no puede bajar de cero en ningún momento y tiene que acabar en cero.',
		'Si un símbolo puede ir dentro de unas comillas, donde no abre ni cierra nada, antes hay que saber qué trozos saltarse.'
	],
	errores: [
		'Contar en vez de emparejar: en ([)] hay un cierre por cada apertura y, aun así, está mal.',
		'Olvidar la última mirada a la pila. Si al acabar queda alguien esperando, falta un cierre.',
		'Sacar de la pila sin comprobar antes si está vacía. Es lo que pasa cuando sobra un cierre.',
		'Decir solo que está mal. Guardar la posición de cada apertura permite señalar cuál se quedó sin cerrar.'
	]
};
