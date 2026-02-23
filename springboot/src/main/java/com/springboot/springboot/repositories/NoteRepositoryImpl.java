package com.springboot.springboot.repositories;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.result.InsertOneResult;
import com.springboot.springboot.models.Note;
import com.springboot.springboot.models.NoteBody;

import jakarta.annotation.PostConstruct;

import org.bson.types.ObjectId;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;

@Repository
public class NoteRepositoryImpl implements NoteRepository {

    private final MongoClient client;
    private MongoCollection<Note> noteCollection;

    public NoteRepositoryImpl(MongoClient mongoClient) {
        this.client = mongoClient;
    }

    @PostConstruct
    void init() {
        noteCollection = client.getDatabase("example").getCollection("notes",
                Note.class);
    }

    @Override
    public String insert(NoteBody note) {
        Note insertable = new Note(note.getName(), note.getTitle(), note.getDescription());
        InsertOneResult result = noteCollection.insertOne(insertable);

        return result.getInsertedId().asObjectId().getValue().toString();
    }

    @Override
    public List<Note> find() {
        return noteCollection.find().into(new ArrayList<>());
    }

    @Override
    public Note findOne(String id) {
        return noteCollection.find(Filters.eq("_id", new ObjectId(id))).first();
    }

    @Override
    public Note update(String id, NoteBody note) {
        Note insertable = noteCollection.find(Filters.eq("_id", new ObjectId(id))).first();
        insertable.setName(note.getName());
        insertable.setDescription(note.getDescription());
        insertable.setTitle(note.getTitle());

        return noteCollection.findOneAndReplace(Filters.eq("_id", new ObjectId(id)), insertable);
    }

    @Override
    public void delete(String id) {
        noteCollection.findOneAndDelete(Filters.eq("_id", new ObjectId(id)));
    }

    @Override
    public void deleteAll() {
        noteCollection.deleteMany(new org.bson.Document());
    }
}