export default {
	idea: 'Un programa crea objetos y deja de usarlos sin avisar. La recolección de basura descubre a cuáles ya no puede llegar y libera su sitio.',
	analogia: 'Como limpiar un almacén. Una forma es apuntar en cada caja cuánta gente la necesita. La otra, pasar de vez en cuando con pegatinas por todo lo que se usa y tirar lo que quede sin pegatina.',
	partes: [
		['Variable', 'Lo que el programa tiene a mano. Todo camino empieza en una de ellas.'],
		['Objeto', 'Un trozo de memoria con datos, que puede señalar a otros objetos.'],
		['En uso', 'Se llega a él desde alguna variable, siguiendo las flechas que hagan falta.'],
		['Basura', 'Sigue en la memoria, pero ningún camino que salga de una variable lleva hasta él.'],
		['Ciclo', 'Objetos que se señalan en círculo.'],
		['Contador', 'Al contar flechas, el número que lleva cada objeto: cuántas le llegan. Suele llamarse contador de referencias.'],
		['Marca', 'Al marcar y barrer, la señal que recibe todo lo que está en uso. Solo dura lo que dura la recogida.']
	],
	usos: [
		'Java, JavaScript, Go y C# buscan lo que está en uso y borran el resto. Son versiones más finas de marcar y barrer.',
		'Python y Swift cuentan flechas. Python pasa además un recolector que busca ciclos.',
		'Los sistemas de ficheros cuentan cuántos nombres tiene un fichero, y lo borran cuando no le queda ninguno.'
	],
	evitar: [
		'Marcar y barrer, si no puede haber pausas, como en el control de una máquina: suele preferirse liberar a mano o contar, que reparte el trabajo.',
		'Contar, si los objetos se señalan en círculo muy a menudo y nadie va a buscar los ciclos.'
	],
	errores: [
		'Creer que un objeto está en uso porque otro lo señala. Lo que cuenta es si hay un camino desde una variable.',
		'Bajar el contador del viejo antes de subir el del nuevo: si son el mismo, se borra algo que hacía falta.',
		'Pensar que con recolector no se puede perder memoria: lo que se queda en una lista olvidada sigue siendo alcanzable, y no se recoge nunca.',
		'Olvidar quitar las marcas al barrer: en la siguiente recogida, lo ya marcado se quedaría aunque sobrara, y no se seguirían sus flechas. Se podría borrar algo en uso.'
	]
};
