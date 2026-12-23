export default {
	idea: 'Cada cosa que haces se apunta en una pila. Deshacer saca la última y la pasa a otra pila, por si te arrepientes.',
	analogia: 'Como dos montones de cartas sobre la mesa. Deshacer pasa una carta del montón izquierdo al derecho; rehacer la devuelve.',
	partes: [
		['Documento', 'Lo que se ve ahora. Es el resultado de hacer, en orden, las acciones olvidadas (si las hay) y después las de la pila de deshacer.'],
		['Acción', 'Lo que se hizo, con los datos justos para poder darle la vuelta: qué palabra se borró, qué ponía antes.'],
		['Pila de deshacer', 'Las acciones hechas, con la más reciente en la cima.'],
		['Pila de rehacer', 'Las acciones deshechas, con la deshecha más reciente en la cima. Se vacía al hacer algo nuevo.']
	],
	costes: [
		{ operacion: 'Hacer algo nuevo', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Puede tirar muchas acciones de la pila de rehacer, pero cada una se tira una sola vez.' },
		{ operacion: 'Deshacer', medio: '1', peor: '1', porque: 'Sale una acción de una pila y entra en la otra, haya las que haya.' },
		{ operacion: 'Rehacer', medio: '1', peor: '1' }
	],
	memoria: 'una acción por cada cambio que se pueda deshacer o rehacer, no una copia del documento.',
	usos: [
		'Los editores de texto, de dibujo y de vídeo.',
		'Los botones atrás y adelante de un navegador. Son las mismas dos pilas, con páginas en vez de acciones.',
		'Los juegos de tablero en los que se puede volver a la jugada anterior.'
	],
	evitar: [
		'Si una acción no tiene vuelta atrás, como enviar un mensaje: apuntarla no sirve de nada.',
		'Si hay que saltar a una versión de hace días sin pasar por las de en medio: para eso se guardan copias completas.'
	],
	errores: [
		'No vaciar la pila de rehacer al hacer algo nuevo. Rehacer repetiría acciones que ya no encajan en el documento.',
		'Apuntar que se borró algo y no qué se borró. Entonces no hay forma de recuperarlo.',
		'Deshacer sin mirar antes si la pila está vacía.',
		'Guardar una copia entera del documento en cada cambio. Funciona, pero gasta muchísima más memoria.',
		'Vaciar la pila de rehacer también al rehacer: solo se podría repetir una acción.'
	]
};
