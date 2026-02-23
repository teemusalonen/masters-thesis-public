package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

func MongoPost(c *gin.Context, noteCollection *mongo.Collection, rdb *redis.Client) {
	body := Note{}
	if err := c.ShouldBind(&body); err != nil {
		c.String(http.StatusBadRequest, "Cannot parse request body")
		return
	}

	now := time.Now().UnixMilli()
	body.CreatedAt = now

	result, err := noteCollection.InsertOne(context.TODO(), body)
	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
		return
	}

	insertedID := result.InsertedID.(primitive.ObjectID).Hex()

	// Insert to Redis
	noteJSON, _ := json.Marshal(body)
	rdb.Set(context.TODO(), insertedID, noteJSON, 0)

	c.String(http.StatusCreated, insertedID)
}

func MongoGet(c *gin.Context, noteCollection *mongo.Collection) {
	cursor, err := noteCollection.Find(context.TODO(), bson.M{})
	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf(`Database error: %v`, err))
		return
	}

	var notes []Note
	if err = cursor.All(context.TODO(), &notes); err != nil {
		c.String(http.StatusInternalServerError, "Error decoding notes")
		return
	}

	if len(notes) == 0 {
		c.JSON(http.StatusOK, []Note{})
	}

	c.JSON(http.StatusOK, notes)
}

func MongoGetOne(c *gin.Context, noteCollection *mongo.Collection) {
	id := c.Param("id")

	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		c.String(http.StatusBadRequest, "Invalid format for _id")
		return
	}

	var foundNote Note
	err = noteCollection.FindOne(context.TODO(), bson.M{"_id": objectID}).Decode(&foundNote)
	if err != nil {
		c.String(http.StatusNotFound, "Note not found")
		return
	}

	c.JSON(http.StatusOK, foundNote)
}



func MongoPut(c *gin.Context, noteCollection *mongo.Collection) {
	id := c.Param("id")

	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		c.String(http.StatusBadRequest, "Invalid format for _id")
		return
	}

	var foundNote Note
	err = noteCollection.FindOne(context.TODO(), bson.M{"_id": objectID}).Decode(&foundNote)
	if err != nil {
		c.String(http.StatusNotFound, "Note not found")
		return
	}

	var noteInput struct {
		Name        string `json:"name"`
		Description string `json:"description"`
		Title       string `json:"title"`
	}

	if err := c.ShouldBindJSON(&noteInput); err != nil {
		c.String(http.StatusBadRequest, "Invalid request body")
		return
	}

	update := bson.M{
		"$set": bson.M{
			"name":        noteInput.Name,
			"description": noteInput.Description,
			"title":       noteInput.Title,
		},
	}
	
	result, err := noteCollection.UpdateOne(context.TODO(), bson.M{"_id": objectID}, update)

	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
		return
	}

	if result.MatchedCount == 0 {
		c.String(http.StatusNotFound, "Note not found")
		return
	}

	c.Status(http.StatusOK)
}

func MongoDelete(c *gin.Context, noteCollection *mongo.Collection) {
	id := c.Param("id")

	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		c.String(http.StatusBadRequest, "Invalid format for _id")
		return
	}

	result, err := noteCollection.DeleteOne(context.TODO(), bson.M{"_id": objectID})
	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
		return
	}

	if result.DeletedCount == 0 {
		c.String(http.StatusNotFound, "Note not found")
		return
	}

	c.String(http.StatusOK, "Note deleted successfully")
}