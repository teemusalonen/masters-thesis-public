package com.springboot.springboot.controllers;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.springboot.springboot.models.MatrixRequest;
import com.springboot.springboot.models.User;
import com.springboot.springboot.services.UserService;

@RestController
public class GeneralController {

    private final UserService userService;

    @Autowired
    public GeneralController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public String getRoot() {
        return "SPRING BOOT";
    }

    @PostMapping("/serialization")
    @ResponseStatus(HttpStatus.OK)
    public List<User> serialize(@RequestBody List<User> users) {
        return userService.serialize(users);
    }

    @PostMapping("/matrix")
    @ResponseStatus(HttpStatus.OK)
    public float[][] multiplyMatrices(@RequestBody MatrixRequest request) {
        var matrix1 = request.getMatrix1();
        var matrix2 = request.getMatrix2();

        if (matrix1.length == 0 || matrix2.length == 0 || matrix1[0].length != matrix2.length) {
            throw new Error("Invalid matrices: Columns of matrix1 must match rows of matrix2.");
        }

        int rows1 = matrix1.length;
        int cols1 = matrix1[0].length;
        int cols2 = matrix2[0].length;

        float[][] result = new float[rows1][cols2];

        for (int i = 0; i < rows1; i++) {
            for (int j = 0; j < cols2; j++) {
                for (int k = 0; k < cols1; k++) {
                    result[i][j] += matrix1[i][k] * matrix2[k][j];
                }
            }
        }

        return result;
    }
}