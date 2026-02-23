package com.springboot.springboot.models;

public class NoteBody {
    private String name;
    private String title;
    private String description;

    public NoteBody(String name, String title, String description) {
        this.description = description;
        this.name = name;
        this.title = title;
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

    public void setName(String name) {
        this.name = name;
    }

    public void setTitle(String title) {
        this.title = title;
    }

}