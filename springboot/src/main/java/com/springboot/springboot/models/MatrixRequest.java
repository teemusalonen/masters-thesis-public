package com.springboot.springboot.models;

public class MatrixRequest {
    private float[][] matrix1;
    private float[][] matrix2;

    public float[][] getMatrix1() {
        return matrix1;
    }

    public void setMatrix1(float[][] matrix1) {
        this.matrix1 = matrix1;
    }

    public float[][] getMatrix2() {
        return matrix2;
    }

    public void setMatrix2(float[][] matrix2) {
        this.matrix2 = matrix2;
    }
}