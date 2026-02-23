package com.springboot.springboot.repositories;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Repository;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.InsertOneModel;
import com.mongodb.client.model.WriteModel;
import com.springboot.springboot.models.User;

import jakarta.annotation.PostConstruct;

@Repository
public class UserRepository {

    private final MongoClient client;
    private MongoCollection<User> userCollection;

    public UserRepository(MongoClient mongoClient) {
        this.client = mongoClient;
    }

    @PostConstruct
    void init() {
        userCollection = client.getDatabase("example").getCollection("users",
                User.class);
    }

    public List<User> insert(List<User> users) {
        List<WriteModel<User>> bulkOperations = users.stream()
                .map(InsertOneModel::new)
                .collect(Collectors.toList());

        userCollection.bulkWrite(bulkOperations);

        List<User> returnValue = userCollection.find().into(new ArrayList<>());

        userCollection.deleteMany(new org.bson.Document());
        return returnValue;

    }

}