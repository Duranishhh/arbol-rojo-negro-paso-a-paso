const DONDE = {
	t: 'Le toca a {pared}. ¿Cómo queda respecto a la recta de {corte}?',
	opciones: ['Entera delante', 'Entera detrás', 'Hay que partirla en dos', 'Justo en la misma recta']
};
const MENOS = { t: 'Se elige la pared que obligue a partir menos paredes de las que quedan aquí. ¿Cuál es?' };

export default {
	'sinParedes': { t: 'Todavía no hay ninguna pared. Añade alguna para empezar.' },
	'vaciar': { t: 'Se quitan todas las paredes, y con ellas el árbol.' },

	// ---- La escena
	'anadir': { t: 'La pared {pared} va de {desde} a {hasta}. De momento es solo una raya en el plano: el árbol se construye aparte.' },
	'anadir.rehacer': {
		t: 'Llega la pared {pared}, de {desde} a {hasta}. El árbol se hizo sin ella, así que lo quitamos: habrá que construirlo otra vez.',
		caso: 'El árbol ya no vale',
		porque: 'También se podría bajar solo la pared nueva por el árbol que ya había. Pero si las paredes se mueven a menudo, sus cortes acaban siendo malos y compensa rehacerlo.'
	},
	'anadir.llena': { t: 'El dibujo admite {maximo} paredes. Quita alguna para seguir.' },
	'anadir.corta': { t: 'Esa pared es demasiado corta para verla bien. Tiene que medir {minimo} como mínimo.' },
	'anadir.repetida': { t: 'Entre esos dos extremos ya está la pared {pared}. No se añade otra encima.', caso: 'Repetida' },
	'anadir.montada': { t: 'Esa pared pisaría a {pared}: están en la misma recta y comparten un tramo. No se añade.', caso: 'Una sobre otra' },
	'quitar': { t: 'La pared {pared} ya no está en la escena.' },
	'quitar.rehacer': { t: 'La pared {pared} ya no está. El árbol contaba con ella, así que lo quitamos: habrá que construirlo otra vez.', caso: 'El árbol ya no vale' },
	'quitar.noEsta': { t: 'La pared {pared} no está en la escena.' },

	// ---- Construir
	'construir.empieza': { t: 'Las {n} paredes empiezan juntas en la raíz: {lista}. Hay que separarlas a base de cortes, y cada corte lo da la recta de una de ellas.' },
	'elegir.primeraRaiz': {
		t: 'Corta la primera, {corte}. Su recta, alargada hasta los bordes, divide el plano en dos lados. A uno lo llamamos «delante» y al otro, «detrás».',
		porque: 'Da igual a qué lado se llame «delante». Lo que importa es no cambiarlo después: el árbol se apoya en esos nombres.'
	},
	'elegir.primera': {
		t: 'Ahora, lo que quedó {donde} de {padre}: {lista}. Corta la primera, {corte}. Su recta solo llega al borde de esta región.',
		porque: 'Las demás regiones ya están separadas de esta. Alargar más la recta partiría paredes sin necesidad.'
	},
	'elegir.menosRaiz': {
		t: 'Probamos la recta de cada pared. La de {corte} {parte}, y no hay ninguna mejor: corta {corte}.', pregunta: MENOS,
		porque: 'Elegir bien cuesta más al construir, pero solo se hace una vez. Cada trozo de menos se ahorra en todos los dibujos que vengan después.'
	},
	'elegir.menos': {
		t: 'Ahora, lo que quedó {donde} de {padre}: {lista}. La recta de {corte} {parte}, y no hay ninguna mejor: corta {corte}.', pregunta: MENOS
	},
	'colocar.delante': { t: '{pared} queda entera delante de {corte}. Pasa a la rama de delante.', caso: 'Entera delante', pregunta: DONDE },
	'colocar.detras': { t: '{pared} queda entera detrás de {corte}. Pasa a la rama de detrás.', caso: 'Entera detrás', pregunta: DONDE },
	'colocar.cruza': {
		t: 'La recta de {corte} atraviesa {pared}, que no cabe en un solo lado. Se parte en dos: {uno} queda delante y {otro}, detrás.', caso: 'Se parte', pregunta: DONDE,
		porque: 'Si se dejara entera en un lado, una parte estaría en el sitio equivocado y al pintar podría tapar lo que no debe.'
	},
	'colocar.recta': {
		t: '{pared} está justo en la recta de {corte}. No queda ni delante ni detrás: se guarda en su mismo nodo.', caso: 'En la misma recta', pregunta: DONDE,
		porque: 'Dos paredes de la misma recta nunca se tapan entre sí, así que pueden pintarse a la vez.'
	},
	'enteras.ambos': { t: 'Se reparten las que quedan enteras en un lado: {delante}, delante de {corte}; {detras}, detrás.' },
	'enteras.delante': { t: '{delante} {n|queda entera|quedan enteras} delante de {corte}: {n|pasa|pasan} a esa rama.' },
	'enteras.detras': { t: '{detras} {n|queda entera|quedan enteras} detrás de {corte}: {n|pasa|pasan} a esa rama.' },
	'hoja': { t: 'Lo que quedó {donde} de {padre} es solo {pared}. No hay nada más que separar: {pared} es una hoja del árbol.' },
	'hoja.unica': { t: 'Solo hay una pared, {pared}. No hay nada que separar: ocupa la raíz y ya está.', caso: 'Una sola pared' },
	'construir.fin': {
		t: 'El árbol está hecho. Paredes de la escena: {paredes}. Trozos en el árbol: {trozos}. Niveles: {niveles}.',
		porque: 'Para construirlo no ha hecho falta saber dónde está el observador. El mismo árbol sirve para mirar desde cualquier sitio.'
	},

	// ---- Pintar
	'pintar.sinArbol': { t: 'Las paredes están, pero el árbol no. Hay que construirlo antes de pintar.' },
	'pintar.empieza': {
		t: 'El observador se pone en {sitio}. Se pintará antes lo que otras paredes puedan tapar. Empezamos por la raíz, {corte}; el árbol no se toca.',
		porque: 'Es lo que hace un pintor con un paisaje: primero el fondo y encima lo cercano. Lo último que se pinta tapa a lo anterior, y así no hay que calcular qué está oculto.'
	},
	'lado.ambos': {
		t: 'El observador está {cerca} de {corte}. Lo que hay {lejos} no puede tapar nada de este lado: va primero. Después, {corte}, y al final lo que hay {cerca}.',
		caso: 'Hay paredes a los dos lados',
		pregunta: { t: 'El observador está {cerca} de {corte}. ¿Qué se pinta primero?', opciones: ['Lo que hay delante de {corte}', 'Lo que hay detrás de {corte}', '{corte}'] },
		porque: 'Para ver algo del otro lado, la mirada tiene que cruzar antes la recta de {corte}. Por eso lo de este lado puede tapar lo del otro, pero nunca al revés.'
	},
	'lado.soloLejos': { t: 'El observador está {cerca} de {corte}. Se pinta primero lo que hay {lejos}, y después {corte}, que puede taparlo.', caso: 'Nada en el lado del observador' },
	'lado.soloCerca': { t: 'El observador está {cerca} de {corte}, y {lejos} no hay nada. Se pinta ya {corte}; lo que hay {cerca} puede taparla y va después.', caso: 'Nada al otro lado' },
	'lado.recta': {
		t: 'El observador está justo en la recta de {corte}. Da igual por qué lado empezar: ninguno puede tapar al otro.', caso: 'Sobre la recta',
		porque: 'Desde ahí, cada mirada se queda siempre en el mismo lado de la recta. Nada de un lado se pone delante de lo del otro.'
	},
	'lado.rectaUno': {
		t: 'El observador está justo en la recta de {corte}, y solo hay paredes {donde}. Da igual el orden: vista de canto, {corte} no puede tapar nada.', caso: 'Sobre la recta'
	},
	'pinta.libre': { t: '{n|Se pinta|Se pintan} {lista}. En esa parte de la vista todavía no había nada.' },
	'pinta.tapa': { t: '{n|Se pinta|Se pintan} {lista} encima de lo que ya había, y {n|tapa|tapan} una parte de {tapadas}.', caso: 'Tapa en parte' },
	'pinta.oculta': { t: '{n|Se pinta|Se pintan} {lista} encima de lo que ya había. De {ocultas} ya no se ve nada.', caso: 'Tapa del todo' },
	'pinta.canto': {
		t: 'Le toca a {lista}, pero el observador está en su misma recta y {n|la ve|las ve} de canto. No {n|ocupa|ocupan} nada en la vista.', caso: 'De canto'
	},
	'pintar.fin': { t: 'Todo pintado, en este orden: {orden}. {v|Se ve la única que había|Se ven todas, enteras o en parte}.' },
	'pintar.finOcultas': {
		t: 'Todo pintado, en este orden: {orden}. {v|Se ve|Se ven} {vistas}. No se {k|ve|ven} {ocultas}.',
		porque: 'Se ha pintado todo, también lo que al final no se ve. Los juegos que usan este árbol suelen recorrerlo al revés, de lo cercano a lo lejano, y paran cuando ya no queda hueco.'
	},
	'pintar.nada': { t: 'Todo recorrido, en este orden: {orden}. Desde aquí no se ve ninguna, porque el observador {n|la tiene|las tiene} de canto.' }
};
