<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\User; 

class GeneralController extends Controller
{
    /**
     * Perform matrix multiplication on two matrices.
     */
    public function matrix(Request $request)
    {
        $matrix1 = $request->input('matrix1');
        $matrix2 = $request->input('matrix2');

        if (!is_array($matrix1) || !is_array($matrix2)) {
            return response()->json(['error' => 'Invalid input, matrices must be arrays'], 400);
        }

        $rows1 = count($matrix1);
        $cols1 = count($matrix1[0]);
        $rows2 = count($matrix2);
        $cols2 = count($matrix2[0]);

        if ($cols1 !== $rows2) {
            return response()->json(['error' => 'Matrix multiplication not possible, column count of A must match row count of B'], 400);
        }

        $result = array_fill(0, $rows1, array_fill(0, $cols2, 0.0));

        for ($i = 0; $i < $rows1; $i++) {
            for ($j = 0; $j < $cols2; $j++) {
                for ($k = 0; $k < $cols1; $k++) {
                    $result[$i][$j] += $matrix1[$i][$k] * $matrix2[$k][$j];
                }
            }
        }

        return response()->json($result);
    }

    public function serialization(Request $request)
    {
        try {
            $users = $request->all(); 

            if (empty($users)) {
                return response()->json(['error' => 'No users data provided'], 400);
            }

            $result = User::insert($users);
            if (!$result) {
                return response()->json(['error' => 'Failed to insert users.'], 500);
            }

            $retrievedUsers = User::all()->toArray();

            if (empty($retrievedUsers)) {
                return response()->json(['error' => 'Failed to get users.'], 500);
            }

            // Remove all entries in the collection
            User::truncate();
            
            return response()->json($retrievedUsers);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Database error: ' . $e->getMessage()], 500);
        }
    }

    public function root(Request $request)
    {
        return response('LARAVEL', 200);
    }

}
