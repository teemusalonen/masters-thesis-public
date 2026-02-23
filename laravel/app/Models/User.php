<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class User extends Model
{
    protected $connection = 'mongodb'; 

    protected $fillable = [
        'index', 'guid', 'isActive', 'balance', 'picture', 'age',
        'eyeColor', 'name', 'gender', 'company', 'email', 'phone',
        'address', 'about', 'registered', 'latitude', 'longitude',
        'tags', 'friends', 'greeting', 'favoriteFruit',
    ];

    protected $hidden = ['id']; 
}
