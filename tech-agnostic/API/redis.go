package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func RedisPost(c *gin.Context, rdb *redis.Client) {
	body := Note{}
	if err := c.ShouldBind(&body); err != nil {
		c.String(http.StatusBadRequest, "Cannot parse request body")
		return
	}

	body.CreatedAt = time.Now().UnixMilli()
	objectID := primitive.NewObjectID().Hex()

	noteJSON, _ := json.Marshal(body)
	rdb.Set(context.TODO(), objectID, noteJSON, 0)

	c.String(http.StatusCreated, objectID)
}

func RedisGetOne(c *gin.Context, rdb *redis.Client) {
	id := c.Param("id")
	noteJSON, err := rdb.Get(context.TODO(), id).Result()
	if err == redis.Nil {
		c.String(http.StatusNotFound, "Note not found")
		return
	} else if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Redis error: %v", err))
		return
	}

	var foundNote Note
	if err := json.Unmarshal([]byte(noteJSON), &foundNote); err != nil {
		c.String(http.StatusInternalServerError, "Error decoding note")
		return
	}
	foundNote.ID = id

	c.JSON(http.StatusOK, foundNote)
}

func RedisPut(c *gin.Context, rdb *redis.Client) {
	id := c.Param("id")
	noteJSON, err := rdb.Get(context.TODO(), id).Result()
	if err == redis.Nil {
		c.String(http.StatusNotFound, "Note not found")
		return
	} else if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Redis error: %v", err))
		return
	}

	var foundNote Note
	if err := json.Unmarshal([]byte(noteJSON), &foundNote); err != nil {
		c.String(http.StatusInternalServerError, "Error decoding note")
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

	foundNote.Name = noteInput.Name
	foundNote.Description = noteInput.Description
	foundNote.Title = noteInput.Title

	updatedNoteJSON, _ := json.Marshal(foundNote)
	rdb.Set(context.TODO(), id, updatedNoteJSON, 0)

	c.Status(http.StatusOK)
}

func RedisDelete(c *gin.Context, rdb *redis.Client) {
	id := c.Param("id")
	deleted, err := rdb.Del(context.TODO(), id).Result()
	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Redis error: %v", err))
		return
	}

	if deleted == 0 {
		c.String(http.StatusNotFound, "Note not found")
		return
	}

	c.String(http.StatusOK, "Note deleted successfully")
}

// ------------------------------------
//
// Deprecated: is not needed with tests
//
// ------------------------------------
func RedisGet(c *gin.Context, rdb *redis.Client) {
	var notes []Note

	notesJSON, err := rdb.Get(context.TODO(), "all-notes").Result()
	if err == redis.Nil || len(notes) == 0 {
		c.JSON(http.StatusOK, []Note{})
		return
	} else if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Redis error: %v", err))
		return
	}

	err = json.Unmarshal([]byte(notesJSON), &notes)
	if err != nil {
		c.String(http.StatusInternalServerError, fmt.Sprintf("Error decoding notes: %v", err))
		return
	}

	c.JSON(http.StatusOK, notes)
}
