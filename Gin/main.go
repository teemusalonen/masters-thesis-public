package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"sort"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Note struct {
	Name        string `json:"name"`
	Title       string `json:"title"`
	Description string `json:"description"`
	CreatedAt   int64  `json:"created_at"`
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
	userCollection := client.Database("example").Collection("users")

	log.Println("Connected to MongoDB, uri:" + mongoURI)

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

	// Returns all notes in the database sorted in order of their creation
	r.GET("/notes", func(c *gin.Context) {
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

		sort.Slice(notes, func(i, j int) bool {
			return notes[i].CreatedAt > notes[j].CreatedAt
		})

		c.JSON(http.StatusOK, notes)
	})

	r.PUT("/notes/:id", func(c *gin.Context) {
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

		foundNote.Name = noteInput.Name
		foundNote.Description = noteInput.Description
		foundNote.Title = noteInput.Title

		result, err := noteCollection.ReplaceOne(context.TODO(), bson.M{"_id": objectID}, foundNote)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		if result.MatchedCount == 0 {
			c.String(http.StatusNotFound, "Note not found")
			return
		}

		c.Status(http.StatusOK)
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

		c.String(http.StatusOK, "Note deleted successfully")
	})

	r.GET("/", func(c *gin.Context) {
		c.String(http.StatusOK, "GIN")
	})

	r.GET("/notes/drop", func(c *gin.Context) {
		_, err = noteCollection.DeleteMany(context.TODO(), bson.M{})
		c.String(http.StatusOK, "deleted all")
	})

	r.GET("/ping", func(c *gin.Context) {
		jsonFile, err := os.Open("generated.json")
		if err != nil {
			fmt.Println("Error opening file:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Cannot open JSON file"})
			return
		}
		defer jsonFile.Close()

		byteValue, err := io.ReadAll(jsonFile)
		if err != nil {
			fmt.Println("Error reading file:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Cannot read JSON file"})
			return
		}

		var result []interface{}
		err = json.Unmarshal(byteValue, &result)
		if err != nil {
			fmt.Println("Error unmarshalling JSON:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid JSON format"})
			return
		}

		// Send the unmarshalled JSON as the response
		c.JSON(http.StatusOK, result)
	})

	r.POST("/serialization", func(c *gin.Context) {
		body := []User{}
		if err := c.ShouldBind(&body); err != nil {
			c.String(http.StatusBadRequest, "Cannot parse request body")
			return
		}

		docs := make([]interface{}, len(body))
		for i, u := range body {
			docs[i] = u
		}

		_, err := userCollection.InsertMany(context.TODO(), docs)
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf("Database error: %v", err))
			return
		}

		var insertedUsers []User
		cursor, err := userCollection.Find(context.TODO(), bson.M{})
		if err != nil {
			c.String(http.StatusInternalServerError, fmt.Sprintf(`Database error: %v`, err))
			return
		}

		if err = cursor.All(context.TODO(), &insertedUsers); err != nil {
			c.String(http.StatusInternalServerError, "Error decoding users")
			return
		}

		_, err = userCollection.DeleteMany(context.TODO(), bson.M{})

		if err != nil {
			c.String(http.StatusInternalServerError, "Error deleting all user entries")
			return
		}

		c.JSON(http.StatusOK, insertedUsers)
	})

	r.POST("/matrix", func(c *gin.Context) {
		type MatrixRequest struct {
			Matrix1 [][]float64 `json:"matrix1"`
			Matrix2 [][]float64 `json:"matrix2"`
		}
		var request MatrixRequest

		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON format"})
			return
		}
		matrix1 := request.Matrix1
		matrix2 := request.Matrix2

		rows1 := len(matrix1)
		cols1 := len(matrix1[0])
		cols2 := len(matrix2[0])

		if len(matrix2) != cols1 {
			c.String(http.StatusBadRequest, "Matrices cannot be multiplied, wrong dimensions")
			return
		}

		result := make([][]float64, rows1)
		for i := range result {
			result[i] = make([]float64, cols2)
		}

		for i := 0; i < rows1; i++ {
			for j := 0; j < cols2; j++ {
				for k := 0; k < cols1; k++ {
					result[i][j] += matrix1[i][k] * matrix2[k][j]
				}
			}
		}

		c.JSON(http.StatusOK, result)
	})

	r.Run(":" + PORT)
}
