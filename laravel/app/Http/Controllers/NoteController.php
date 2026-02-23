<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Note; 

class NoteController extends Controller
{
    public function store(Request $request)
    {
        $note = Note::create([
            'name' => $request->name,
            'title' => $request->title,
            'description' => $request->description,
            'created_at' => round(microtime(true) * 1000),
        ]);

        return response($note->_id, 201);
    }

    /**
     * Retrieve all notes from MongoDB and sort them in order of created_at
     */
    public function index()
    {
        $notes = Note::all();
        $sortedNotes = $notes->sortByDesc('created_at');

        return response()->json($sortedNotes->values()->all());
    }

    /**
     * Delete a note based on the provided _id in the URL
     */
    public function destroy($id)
    {
        $note = Note::find($id);

        if (!$note) {
            return response()->json(['error' => 'Note not found'], 404);
        }

        $note->delete();

        return response()->json(['message' => 'Note deleted successfully'], 200);
    }

    public function destroyAll()
    {
        Note::truncate();
        return response()->json(['message' => 'Deleted all'], 200);

    }

    public function update($id, Request $request)
    {
        $note = Note::find($id);

        if (!$note) {
            return response()->json(['error' => 'Note not found'], 404);
        }

        $validated = $request->validate([
            'name' => 'required|string',
            'title' => 'required|string',
            'description' => 'required|string',
        ]);

        $note->update($validated);

        return response()->json(['message' => 'ok'], 200);
    }
}
