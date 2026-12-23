export default {
	idea: 'Se elige un valor, el pivote, y se ponen los menores a un lado y los mayores al otro. Después se hace lo mismo con cada lado.',
	analogia: 'Como ordenar a una clase por estatura: eliges a una persona, los más bajos se ponen a su izquierda y los más altos a su derecha. Luego cada grupo hace lo mismo por su cuenta.',
	partes: [
		['Pivote', 'El valor con el que se comparan los demás. La línea discontinua marca su altura.'],
		['Zona azul y zona amarilla', 'Los que ya se han separado: en azul los pequeños y en amarillo los grandes.'],
		['Casillas verdes', 'Valores que ya están en su sitio definitivo.'],
		['Punteros «izq» y «der»', 'Solo en el reparto de Hoare. Salen de los extremos y avanzan hasta encontrarse o cruzarse.'],
		['Pendientes', 'Una pila con los tramos que faltan. «De 2 a 5» quiere decir de la posición 2 a la 5.'],
		['Letras', 'Distinguen a los repetidos por orden de llegada: 5a llegó antes que 5b.']
	],
	memoria: 'el propio arreglo y una pila pequeña con los tramos pendientes. Atendiendo siempre primero al tramo más corto, la pila nunca pasa de unos pocos.',
	usos: [
		'Es la ordenación de uso general más conocida: en la práctica suele ser la más rápida.',
		'Cuando no sobra memoria: no necesita otro arreglo.',
		'La misma idea de repartir sirve para encontrar el valor que quedaría en medio, o los diez mejores, sin ordenarlo todo.'
	],
	evitar: [
		'Cuando hay que respetar el orden de llegada de los iguales.',
		'Cuando un caso muy lento sería un problema: por mala suerte, o porque alguien prepare los datos, puede tardar muchísimo.'
	],
	errores: [
		'Elegir siempre de pivote el primero o el último cuando los datos pueden llegar casi ordenados: los repartos salen desiguales y el trabajo se dispara.',
		'Creer que después de repartir cada lado ya está ordenado. Solo está separado.',
		'En el reparto de Lomuto, volver a meter el pivote en uno de los lados cuando ya está en su sitio.',
		'En el de Hoare, pensar que el pivote queda en medio. Puede acabar en cualquiera de los dos lados.',
		'Olvidar los repetidos: con muchos iguales, el reparto de Lomuto los deja a todos en el mismo lado.'
	]
};
