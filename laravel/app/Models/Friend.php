<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class Friend extends Model
{
    protected $connection = 'mongodb';

    protected $fillable = [
        'name', 'id', 
    ];
}
