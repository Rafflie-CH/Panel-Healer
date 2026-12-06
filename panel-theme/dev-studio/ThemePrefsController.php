<?php

namespace App\Http\Controllers\Nusantara;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ThemePrefsController extends Controller
{
    private const PATH = 'nusantara/theme-prefs.json';

    public function show()
    {
        $data = [];
        if (Storage::disk('local')->exists(self::PATH)) {
            $data = json_decode(Storage::disk('local')->get(self::PATH), true) ?: [];
        }

        return response()->json(['global' => $data['global'] ?? null]);
    }

    public function save(Request $request)
    {
        $user = $request->user();
        if (!$user || !$user->root_admin) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        $prefs = $request->input('global');
        if (!is_array($prefs)) {
            return response()->json(['error' => 'invalid'], 422);
        }

        Storage::disk('local')->put(self::PATH, json_encode(['global' => $prefs], JSON_UNESCAPED_SLASHES));

        return response()->json(['ok' => true]);
    }
}
