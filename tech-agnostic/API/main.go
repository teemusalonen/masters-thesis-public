package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math/rand/v2"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Note struct {
	ID          string `json:"_id,omitempty" bson:"_id,omitempty"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Title       string `json:"title"`
	CreatedAt   int64  `json:"created_at,omitempty" bson:"created_at"`
}

var PORT string = "9090"

func main() {
	gin.SetMode(gin.ReleaseMode)
	r := gin.Default()

	mongoURI := "mongodb://mongo:27017"

	client, err := mongo.Connect(context.TODO(), options.Client().ApplyURI(mongoURI))
	if err != nil {
		log.Fatal(err)
	}

	noteCollection := client.Database("example").Collection("notes")

	log.Println("Connected to MongoDB, uri:" + mongoURI)

	rdb := redis.NewClient(&redis.Options{
		Addr:     "redis:6379",
		Password: "", // no password set
		DB:       0,  // use default DB
	})

	r.GET("/", func(c *gin.Context) {
		c.String(http.StatusOK, "TECH-AGNOSTIC")
	})

	r.POST("/notes", func(c *gin.Context) {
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

		c.String(http.StatusCreated, insertedID)
	})

	r.GET("/notes/:id", func(c *gin.Context) {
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
	})

	r.PUT("/notes/:id", func(c *gin.Context) {
		id := c.Param("id")

		objectID, err := primitive.ObjectIDFromHex(id)
		if err != nil {
			c.String(http.StatusBadRequest, "Invalid format for _id")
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

		c.JSON(http.StatusOK, Note{ID: objectID.Hex(), Name: noteInput.Name, Description: noteInput.Description, Title: noteInput.Title})
	})

	r.DELETE("/notes/:id", func(c *gin.Context) {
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

		c.JSON(http.StatusOK, objectID)
	})

	r.GET("/notes/drop", func(c *gin.Context) {
		_, err = noteCollection.DeleteMany(context.TODO(), bson.M{})
		if err != nil {
			c.String(http.StatusInternalServerError, err.Error())
			return
		}

		err = rdb.FlushDB(context.TODO()).Err()
		if err != nil {
			c.String(http.StatusInternalServerError, err.Error())
			return
		}
		c.String(http.StatusOK, "deleted all")
	})

	r.GET("/notes/populate", func(c *gin.Context) {
		var notes = []Note{}

		now := time.Now().UnixMilli()
		oneYearMillis := int64(365 * 24 * 60 * 60 * 1000)

		for i := 0; i < 5000; i++ {
			randomOffset := rand.Int64N(oneYearMillis)
			randomCreatedAt := now - randomOffset

			// TODO: make id a number to be able to query at random?
			objId := primitive.NewObjectID().Hex()
			note := Note{
				ID:          objId,
				Name:        fmt.Sprintf("name-%d", randomCreatedAt),
				Description: fmt.Sprintf("description-%d", randomCreatedAt),
				Title:       fmt.Sprintf("title-%d", randomCreatedAt),
				CreatedAt:   randomCreatedAt,
			}
			notes = append(notes, note)

			rdb.Set(context.TODO(), objId, note, 0)
		}

		// Convert []Note to []interface{} for InsertMany
		documents := make([]interface{}, len(notes))
		for i, note := range notes {
			documents[i] = note
		}

		_, err := noteCollection.InsertMany(context.TODO(), documents)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		cursor, err := noteCollection.Find(context.TODO(), bson.M{})
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf(`Database error: %v`, err))
			return
		}

		var foundNotes []Note
		if err = cursor.All(context.TODO(), &foundNotes); err != nil {
			c.String(http.StatusInternalServerError, "Error decoding notes")
			return
		}

		if len(foundNotes) == 0 {
			c.JSON(http.StatusOK, []Note{})
		}

		notesJSON, err := json.Marshal(foundNotes)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Error encoding notes: %v", err))
			return
		}

		err = rdb.Set(context.TODO(), "all-notes", notesJSON, 0).Err()
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Redis error: %v", err))
			return
		}

		c.Status(http.StatusCreated)
	})

	//
	// --------------- Redis -----------------
	//

	r.GET("/redis/:id", func(c *gin.Context) {
		RedisGetOne(c, rdb)
	})

	r.POST("/redis", func(c *gin.Context) {
		// Use MongoPost, as it inserts to both Redis and Mongo
		MongoPost(c, noteCollection, rdb)
	})


	//
	// --------------- Mongo -----------------
	//

	r.GET("/mongo", func(c *gin.Context) {
		MongoGet(c, noteCollection)
	})

	r.GET("/mongo/:id", func(c *gin.Context) {
		MongoGetOne(c, noteCollection)
	})

	r.POST("/mongo", func(c *gin.Context) {
		MongoPost(c, noteCollection, rdb)
	})

	r.PUT("/mongo/:id", func(c *gin.Context) {
		MongoPut(c, noteCollection)
	})

	r.DELETE("/mongo/:id", func(c *gin.Context) {
		MongoDelete(c, noteCollection)
	})

	//
	// --------------- Batch -----------------
	//

	r.POST("/batch", func(c *gin.Context) {
		var body []BatchRequest
		if err := c.ShouldBind(&body); err != nil {
			c.String(http.StatusBadRequest, "Cannot parse request body")
			return
		}

		responses := make([]BatchResponse, 4)

		//
		// --- POSTS ---
		//
		var postReq *BatchRequest

		for i := 0; i < len(body); i++ {
			if body[i].Method == "POST" {
				postReq = &body[i]
				break
			}
		}

		if postReq == nil {
			panic("No post request provided in request")
		}

		var note Note
		if err := json.Unmarshal(postReq.Body, &note); err != nil {
			c.String(http.StatusBadRequest, err.Error())
			return
		}

		note.CreatedAt = time.Now().UnixMilli()
		result, err := noteCollection.InsertOne(context.TODO(), note)
		if err != nil {
			c.String(http.StatusBadRequest, err.Error())
			return
		}

		noteId := result.InsertedID.(primitive.ObjectID)

		responses[0].Method = "POST"
		responses[0].Body = noteId
		responses[0].Status = 201

		//
		// GET
		//
		var foundNote Note

		cursor := noteCollection.FindOne(context.TODO(), bson.M{"_id": noteId})

		err = cursor.Decode(&foundNote)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		responses[1].Method = "GET"
		responses[1].Body = foundNote
		responses[1].Status = http.StatusOK

		//
		// PUT
		//
		newName := note.Name + "updated"
		newDesc := note.Description + "updated"
		newTitle := note.Title + "updated"

		updateFilter := bson.M{"_id": noteId}
		update := bson.M{
			"$set": bson.M{
				"name":        newName,
				"description": newDesc,
				"title":       newTitle,
			},
		}

		updateResult, err := noteCollection.UpdateOne(context.TODO(), updateFilter, update)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		if updateResult.ModifiedCount == 0 {
			c.String(http.StatusInternalServerError, "Could not update document")
			return
		}

		responses[2].Method = "PUT"
		responses[2].Status = http.StatusOK
		responses[2].Body = Note{ID: noteId.Hex(), Name: newName, Description: newDesc, Title: newTitle}

		//
		// DELETE
		//

		dr, err := noteCollection.DeleteOne(context.TODO(), bson.M{"_id": noteId})

		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		if dr.DeletedCount == 0 {
			c.String(http.StatusInternalServerError, "Could not delete document")
			return
		}

		responses[3].Method = "DELETE"
		responses[3].Status = http.StatusOK
		responses[3].Body = noteId

		c.JSON(http.StatusOK, responses)
	})

	r.GET("/sort/:function", func(c *gin.Context) {
		var notes []Note

		cursor, err := noteCollection.Find(context.TODO(), bson.M{})
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
			return
		}
		defer cursor.Close(context.TODO())

		if err := cursor.All(context.TODO(), &notes); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to decode notes"})
			return
		}

		function := c.Param("function")

		switch function {
		case "insertion":
			InsertionSort(notes)
		case "selection":
			SelectionSort(notes)
		case "quick":
			QuickSort(notes)
		default:
			c.JSON(http.StatusBadRequest, gin.H{"error": "Unknown sort function"})
			return
		}

		c.JSON(http.StatusOK, notes)
	})

	r.Run(":" + PORT)
}
