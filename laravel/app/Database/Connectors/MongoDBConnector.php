<?php

namespace App\Database\Connectors;

use Illuminate\Database\Connectors\Connector;
use MongoDB\Client as MongoClient;

class MongoDBConnector extends Connector
{
    public function connect(array $config)
    {
        $client = new MongoClient(
            "mongodb://{$config['username']}:{$config['password']}@{$config['host']}:{$config['port']}/{$config['database']}",
            $config['options']
        );
        return $client->selectDatabase($config['database']);
    }
}