package com.springboot.springboot.models;

import org.bson.codecs.pojo.annotations.BsonId;
import org.bson.codecs.pojo.annotations.BsonProperty;
import org.bson.types.ObjectId;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

public class Note {

    @BsonProperty("_id")
    @BsonId
    @JsonIgnore
    private ObjectId id;

    private String name;
    private String title;
    private String description;
    @BsonProperty("created_at")
    @JsonProperty("created_at")
    private long created_at;

    public Note(String name, String title, String description) {
        this.description = description;
        this.name = name;
        this.title = title;
        this.created_at = System.currentTimeMillis();
    }

    public Note() {
    };

    public ObjectId getId() {
        return this.id;
    }

    @JsonIgnore
    public long getCreatedAt() {
        return this.created_at;
    }

    public void setCreatedAt(long created_at) {
        this.created_at = created_at;
    }

    public String getName() {
        return this.name;
    }

    public String getDescription() {
        return this.description;
    }

    public String getTitle() {
        return this.title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setId(ObjectId id) {
        this.id = id;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setTitle(String title) {
        this.title = title;
    }

}
