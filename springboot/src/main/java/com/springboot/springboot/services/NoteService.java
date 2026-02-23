package com.springboot.springboot.services;

import java.util.List;

import org.springframework.stereotype.Service;

import com.springboot.springboot.models.Note;
import com.springboot.springboot.models.NoteBody;
import com.springboot.springboot.repositories.NoteRepository;

@Service
public class NoteService {

    private final NoteRepository noteRepository;

    public NoteService(NoteRepository noteRepository) {
        this.noteRepository = noteRepository;
    }

    public List<Note> getNotes() {
        return noteRepository.find();
    }

    public String postNote(NoteBody note) {
        return noteRepository.insert(note);
    }

    public void deleteNote(String id) {
        noteRepository.delete(id);
    }

    public void updateNote(String id, NoteBody note) {
        noteRepository.update(id, note);
    }

    public void deleteAll() {
        noteRepository.deleteAll();
    }
}
