const CUANTO = 'La palabra tiene que avanzar.';
const EN_BM = 'La {letra} del texto no coincide con la {otra} de la posición {lugar} de la palabra. ¿Cuánto avanza la palabra?';
const DOS_REGLAS = {
	porque: 'Ninguno de los dos avances se salta una aparición. Por eso se puede coger siempre el mayor.',
	pregunta: { t: 'La letra que ha fallado permite avanzar {letra}, y el final que ya coincidía, {final}. ¿Cuánto avanza la palabra?' }
};

export default {
	'texto': { t: 'Este es el texto nuevo, con {letras} {letras|letra|letras}. Las posiciones se cuentan desde 0.' },
	'noCabe': { t: '«{palabra}» mide {m} y el texto solo {n}: la palabra se sale, así que no puede estar.', caso: 'No cabe' },

	'coinciden': { t: '{cuantas|Coincide|Coinciden} {cuantas} {cuantas|letra|letras seguidas}: «{trozo}». Hay que seguir con la siguiente.' },
	'coinciden.mas': { t: 'Además de lo conservado, {cuantas|coincide|coinciden} {cuantas} {cuantas|letra|letras} más: «{trozo}». Hay que seguir con la siguiente.' },
	'falla': { t: 'En la posición {lugar} el texto tiene una {letra} y la palabra, una {otra}. No coinciden: la palabra no está en la posición {posicion}.' },
	'aparece': { t: 'Coincide la palabra entera: «{palabra}» aparece en la posición {posicion}.', caso: 'Aparición' },
	'avanza.falla': { t: 'La palabra avanza a la posición {posicion}. Su primera letra, {otra}, no coincide con la {letra} del texto: tampoco está aquí.' },
	'avanza.coinciden': { t: 'La palabra avanza a la posición {posicion}. Ahora {cuantas|coincide|coinciden} {cuantas} {cuantas|letra|letras seguidas}: «{trozo}».' },
	'avanza.aparece': { t: 'La palabra avanza a la posición {posicion} y ahí coincide entera: «{palabra}» aparece.', caso: 'Aparición' },
	'fin.si': {
		t: 'El siguiente avance sacaría la palabra del texto: hemos terminado. «{palabra}» aparece {veces} {veces|vez, en la posición|veces, en las posiciones} {posiciones}. En total, {comparaciones} {comparaciones|comparación|comparaciones} de letras.', caso: 'Está'
	},
	'fin.no': {
		t: 'El siguiente avance sacaría la palabra del texto: hemos terminado y «{palabra}» no está. En total, {comparaciones} {comparaciones|comparación|comparaciones} de letras.', caso: 'No está'
	},

	'ingenua.empezar': { t: 'Ponemos «{palabra}» bajo el principio del texto. Vamos a comparar cada letra con la que tiene encima, de izquierda a derecha.' },
	'ingenua.una': {
		t: 'La palabra avanza una sola posición, a la {posicion}, y vuelve a empezar por su primera letra. Lo que ya se sabía de las {coincidian} letras que coincidían se olvida.',
		porque: 'Avanzar más sin pensar es peligroso: la palabra podría empezar dentro de esas letras. Los otros métodos averiguan cuánto se puede avanzar sin perder ninguna.',
		pregunta: { t: `${CUANTO} Este método no recuerda nada de lo que ha mirado. ¿Cuánto avanza?` }
	},

	'tabla.empezar': {
		t: 'Antes de buscar estudiamos «{palabra}». Bajo cada letra anotaremos el borde: cuántas letras del final, hasta ahí, repiten el principio.',
		porque: 'Un borde es un trozo que está al principio y también al final. En «abcab» el borde es «ab» y mide 2. No vale el trozo entero, que siempre se repite a sí mismo.'
	},
	'tabla.primera': { t: 'La primera letra, {letra}, está sola: no hay un principio y un final distintos que comparar. Su borde mide 0.' },
	'tabla.crece': {
		t: 'La {letra} de la posición {lugar} coincide con la {otra} de la copia. «{comienzo}» empieza y acaba por «{trozo}»: el borde mide {borde}.',
		porque: 'La copia es la misma palabra, desplazada. Lo que queda emparejado es a la vez un final y un principio.'
	},
	'tabla.cero': { t: 'La {letra} de la posición {lugar} no coincide con la primera letra, {otra}. Ningún final repite el principio: el borde mide 0.' },
	'tabla.choca': { t: 'La {letra} de la posición {lugar} no coincide con la {otra} de la copia. El borde, que medía {borde}, no puede crecer.' },
	'tabla.acorta': {
		t: 'Probamos con el siguiente borde más corto. Ya está anotado bajo la posición {lugar}, donde acababa el principio repetido: {borde}. La copia se desplaza y se vuelve a comparar.',
		porque: 'Un borde más corto tiene que ser también un borde del que acaba de fallar. Por eso basta mirar la tabla y no hace falta probar todos los tamaños.',
		pregunta: { t: 'El borde de {largo} no ha podido crecer. ¿Cuántas letras tiene el siguiente que se prueba?' }
	},
	'tabla.hecha': { t: 'La tabla está completa. Al buscar dirá, cuando una letra falle, cuántas de las que ya coincidían se pueden conservar.' },

	'kmp.empezar': { t: 'Ya podemos buscar. Ponemos «{palabra}» bajo el principio del texto y comparamos de izquierda a derecha.' },
	'kmp.conserva': {
		t: 'Coincidían {coincidian} letras, y el borde anotado bajo la última, {ultima}, es {conservadas}. La palabra avanza {salto} y conserva «{trozo}», que no se vuelve a mirar.',
		porque: 'El final de lo que coincidía es igual que el principio de la palabra. Al avanzar, ese principio cae justo debajo y ya se sabe que encaja. Cualquier avance menor fallaría.',
		pregunta: { t: 'Coincidían {coincidian} letras y el borde de la última es {conservadas}. ¿Cuánto avanza la palabra?' }
	},
	'kmp.nada': {
		t: '{coincidian|Coincidía|Coincidían} {coincidian} {coincidian|letra|letras}, y el borde anotado bajo la última, {ultima}, es 0. No se conserva ninguna: la palabra avanza {salto}.',
		porque: 'Si el borde es 0, la palabra no puede empezar dentro de lo que ya coincidía. Se pasa todo de una vez.',
		pregunta: { t: 'Coincidían {coincidian} letras y el borde de la última es 0. ¿Cuánto avanza la palabra?' }
	},

	'bm.ultimas': {
		t: 'Anotamos en qué posición de «{palabra}» está cada letra. Si una se repite, vale la de más a la derecha.',
		porque: 'Cuando el texto tenga una letra que no encaja, esta tabla dirá cuánto avanzar para ponerle debajo una igual. La de más a la derecha da el avance más corto, el que no se salta nada.'
	},
	'bm.empezar': { t: 'Ponemos «{palabra}» bajo el principio del texto, pero comparamos al revés: de la última letra hacia la primera.' },
	'bm.falla': { t: 'Se empieza por la última letra de la palabra, {otra}. En la posición {lugar} el texto tiene una {letra}: no coinciden y no hace falta mirar más aquí.' },
	'bm.coinciden': { t: 'Empezando por el final, {cuantas|coincide|coinciden} {cuantas} {cuantas|letra|letras}: «{trozo}». Seguimos hacia la izquierda.' },
	'bm.aparece': { t: 'De la última letra a la primera, coinciden todas: «{palabra}» aparece en la posición {posicion}.', caso: 'Aparición' },
	'bm.noEsta': {
		t: 'En la palabra no hay ninguna {letra}. Mientras la tenga encima fallará, así que avanza {salto} y la deja atrás.', caso: 'La letra no está',
		porque: 'Una sola letra del texto descarta de golpe todas las posiciones que la incluyen.',
		pregunta: { t: EN_BM }
	},
	'bm.alinea': {
		t: 'La última {letra} de la palabra está en la posición {ultima}. La palabra avanza {salto} para ponerla debajo de la {letra} del texto.', caso: 'La letra está antes',
		porque: 'Con cualquier avance menor, debajo de esa letra del texto quedaría otra distinta, y volvería a fallar.',
		pregunta: { t: EN_BM }
	},
	'bm.atras': {
		t: 'La última {letra} de la palabra está en la posición {ultima}, a la derecha de la que ha fallado. Emparejarlas sería ir hacia atrás: solo se avanza 1.', caso: 'La letra está después',
		porque: 'La tabla solo recuerda la última posición de cada letra. Aquí no ayuda, y avanzar 1 siempre es seguro.'
	},
	'bm.unaMas': { t: 'Aquí no ha fallado ninguna letra, así que la tabla no ayuda. La palabra avanza 1, a la posición {posicion}, y sigue buscando.' },
	'bm.trasAparecer': {
		t: 'Para buscar más apariciones miramos el avance anotado bajo la primera letra: {salto}.',
		porque: 'Ese avance se calculó suponiendo que todo lo de detrás coincidía. Sirve igual si coincide la palabra entera.'
	},
	'bm.ganaLetra': { t: 'La letra que ha fallado permite avanzar {letra}; el final que coincidía, {final}. Se toma el mayor: la palabra avanza {salto}.', caso: 'Gana la letra', ...DOS_REGLAS },
	'bm.ganaFinal': { t: 'La letra que ha fallado permite avanzar {letra}; el final que coincidía, {final}. Se toma el mayor: la palabra avanza {salto}.', caso: 'Gana el final', ...DOS_REGLAS },
	'bm.empate': { t: 'La letra que ha fallado y el final que coincidía permiten lo mismo: la palabra avanza {salto}.', caso: 'Empate' },
	'bm.ahorro': {
		t: 'De las {n} letras del texto, {cuantas} no se {cuantas|ha|han} mirado nunca. Aun así, es seguro que no se ha escapado ninguna aparición.',
		porque: 'Los métodos que comparan de izquierda a derecha pasan por todas, salvo quizá las últimas. Este puede saltarse más cuanto más larga es la palabra.'
	},

	'final.empezar': {
		t: 'Cuando falle una letra, las de su derecha ya habrán coincidido, y eso ayuda. Bajo cada letra de «{palabra}» anotaremos cuánto avanzar si falla ella.',
		porque: 'La palabra se comparará desde el final hacia el principio. Si se conoce qué trozo ha coincidido, se sabe qué avances vuelven a encajar con él y cuáles no.'
	},
	'final.ultima': { t: 'Si falla la última, {letra}, aún no ha coincidido nada. Se avanza {salto}: lo justo para que en su sitio no quede otra igual, que también fallaría.' },
	'final.vuelve': {
		t: 'Si falla la {letra} de la posición {lugar}, ha coincidido «{final}». Avanzando {salto}, la palabra vuelve a tener «{final}» en ese sitio, con otra letra delante.',
		porque: 'Si delante estuviera la misma letra que acaba de fallar, volvería a fallar. Por eso tiene que ser otra.'
	},
	'final.comienzo': {
		t: 'Si falla la {letra} de la posición {lugar}, ha coincidido «{final}». La palabra empieza por «{comienzo}», igual que acaba: avanza {salto} y pone ese principio donde estaba el final.'
	},
	'final.nada': { t: 'Si falla la {letra} de la posición {lugar}, ha coincidido «{final}», y ningún avance menor puede volver a encajar ahí. La palabra se aparta entera: avanza {salto}.' },

	'rk.empezar': {
		t: 'Vamos a resumir «{palabra}» en un solo número, su huella. Cada letra vale su puesto en el abecedario, sin contar la eñe: la a es 1, la b es 2… Empezamos en 0.',
		porque: 'Comparar dos números es inmediato. Comparar dos trozos de texto obliga a ir letra a letra.'
	},
	'rk.letra': { t: 'Le toca a la {letra}, que vale {numero}. Multiplicamos por 10 lo que había y le sumamos {numero}: la huella va por {huella}.', porque: 'Al multiplicar por 10 cada letra pesa distinto según su sitio, como las cifras de un número. Así «ab» y «ba» no dan lo mismo.' },
	'rk.resto': {
		t: 'Le toca a la {letra}, que vale {numero}. Lo que había, por 10 y más {numero}, da {total}. Lo dividimos entre {modulo} y guardamos solo el resto: {huella}.',
		porque: 'Quedarse con el resto evita que el número crezca sin parar con palabras largas. La huella siempre queda por debajo de {modulo}.'
	},
	'rk.trozo': { t: 'Con la misma cuenta, el primer trozo del texto igual de largo que la palabra, «{trozo}», tiene la huella {huella}.' },
	'rk.distinta': {
		t: 'La huella del trozo es {trozo} y la de la palabra, {palabra}. Son distintas, así que aquí no está: no hace falta comparar ninguna letra.',
		porque: 'La misma palabra da siempre la misma huella. Si las huellas son distintas, las letras también lo son.'
	},
	'rk.peso': {
		t: 'Al avanzar, la primera letra sale. Dentro de la huella está multiplicada {veces} {veces|vez|veces} por 10. Lo que da eso, tras quedarnos con el resto, es su peso: {peso}. Lo guardamos para poder quitarla.',
		porque: 'El peso es el mismo para todos los trozos, porque todos miden igual. Se calcula una sola vez.'
	},
	'rk.pesoUno': { t: 'Al avanzar, la primera letra sale. Con una sola letra por trozo no se ha multiplicado por nada: su peso es {peso}.' },
	'rk.quita': {
		t: 'Quitamos la {sale} que sale, sin repetir toda la cuenta: restamos su número, {numero}, multiplicado por su peso, {peso}, y nos quedamos con el resto: {queda}.',
		porque: 'Si la resta sale negativa, se le suma el divisor hasta que deje de serlo. El resto no cambia.'
	},
	'rk.anade': { t: 'Entra la {entra}, que vale {numero}: multiplicamos por 10 lo que quedaba y le sumamos {numero}. El resto es la huella del trozo nuevo: {huella}.' },
	'rk.ruedaDistinta': { t: 'Sale la {sale} y entra la {entra}. Una sola cuenta da la huella nueva, {huella}, que no es {palabra}: aquí tampoco está.' },
	'rk.rueda': { t: 'Sale la {sale} y entra la {entra}. Una sola cuenta da la huella nueva: {huella}.' },
	'rk.sospecha': {
		t: 'Las dos huellas son {huella}. Eso es solo un aviso, porque dos trozos distintos pueden dar el mismo número: toca comparar las letras.',
		porque: 'Hay muchísimas palabras posibles y pocas huellas, así que varias tienen que compartirla.',
		pregunta: { t: 'La huella del trozo es la misma que la de la palabra. ¿Qué se puede asegurar?', opciones: ['Que la palabra está aquí', 'Nada todavía: hay que comparar las letras'] }
	},
	'rk.falsa': {
		t: 'Era un falso aviso: «{trozo}» y «{palabra}» comparten la huella {huella} por casualidad.', caso: 'Falso aviso',
		porque: 'Por eso nunca basta con la huella. Con un divisor más grande hay más huellas posibles y menos casualidades.'
	}
};
