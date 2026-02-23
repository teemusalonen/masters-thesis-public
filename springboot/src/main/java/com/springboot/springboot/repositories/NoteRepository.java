package com.springboot.springboot.repositories;

import org.springframework.stereotype.Repository;

import com.springboot.springboot.models.Note;
import com.springboot.springboot.models.NoteBody;

import java.util.List;

@Repository
public interface NoteRepository {

    String insert(NoteBody note);

    List<Note> find();

    Note findOne(String id);

    Note update(String id, NoteBody note);

    void delete(String id);

    void deleteAll();

}