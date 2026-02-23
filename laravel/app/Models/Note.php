<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class Note extends Model
{
    protected $connection = 'mongodb';

    // Disable automatic timestamps
    public $timestamps = false;

    protected $hidden = ['id']; // omit id

    protected $fillable = ['name', 'title', 'description', 'created_at'];
}
