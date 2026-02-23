package main

// Sorts descending by selection sort
func QuickSort(notes []Note) {
	if len(notes) < 2 {
		return
	}

	left, right := 0, len(notes)-1
	pivot := len(notes) / 2

	notes[pivot], notes[right] = notes[right], notes[pivot]

	for i := range notes {
		if notes[i].CreatedAt > notes[right].CreatedAt {
			notes[i], notes[left] = notes[left], notes[i]
			left++
		}
	}

	notes[left], notes[right] = notes[right], notes[left]

	QuickSort(notes[:left])
	QuickSort(notes[left+1:])
}



// Sorts descending by selection sort
func SelectionSort(notes []Note) {
	n := len(notes)
	for i := 0; i < n-1; i++ {
		maxIdx := i
		for j := i + 1; j < n; j++ {
			if notes[j].CreatedAt > notes[maxIdx].CreatedAt {
				maxIdx = j
			}
		}
		notes[i], notes[maxIdx] = notes[maxIdx], notes[i]
	}
}



// Sorts descending by insertion sort
func InsertionSort(notes []Note) {
	for i := 1; i < len(notes); i++ {
		key := notes[i]
		j := i - 1

		for j >= 0 && notes[j].CreatedAt < key.CreatedAt {
			notes[j+1] = notes[j]
			j--
		}
		notes[j+1] = key
	}
}
