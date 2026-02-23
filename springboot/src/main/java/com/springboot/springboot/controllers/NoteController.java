package com.springboot.springboot.controllers;

import java.util.Collections;
import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.springboot.springboot.models.Note;
import com.springboot.springboot.models.NoteBody;
import com.springboot.springboot.services.NoteService;

@RestController
@RequestMapping("/notes")
public class NoteController {

    private final NoteService noteService;

    @Autowired
    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public List<Note> getNotes() {
        List<Note> notes = noteService.getNotes();

        Collections.sort(notes, new Comparator<Note>() {
            public int compare(Note note1, Note note2) {
                return (int) (note2.getCreatedAt() - note1.getCreatedAt());
            }
        });
        return notes;
    }

    @GetMapping("/drop")
    @ResponseStatus(HttpStatus.OK)
    public void deleteAll() {
        noteService.deleteAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    public String postNote(@RequestBody NoteBody note) {
        return noteService.postNote(note);
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public void putNote(@PathVariable String id, @RequestBody NoteBody note) {
        noteService.updateNote(id, note);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public void deleteNote(@PathVariable String id) {
        noteService.deleteNote(id);
    }
}