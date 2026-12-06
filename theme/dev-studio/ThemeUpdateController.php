<?php

namespace App\Http\Controllers\Nusantara;

use App\Http\Controllers\Controller;
use App\Services\Nusantara\ThemeUpdater;
use Illuminate\Http\Request;
use Throwable;

class ThemeUpdateController extends Controller
{
    public function __construct(private ThemeUpdater $updater) {}

    public function status(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        return response()->json($this->updater->status((bool) $request->boolean('fresh')));
    }

    public function update(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        try {
            return response()->json($this->updater->update((bool) $request->boolean('force')));
        } catch (Throwable $e) {
            return response()->json(['error' => 'update_failed', 'message' => $e->getMessage()], 500);
        }
    }

    public function auto(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        $this->updater->setAuto($request->boolean('enabled'));

        return response()->json(['ok' => true, 'auto' => $request->boolean('enabled')]);
    }

    private function admin(Request $request): bool
    {
        $user = $request->user();

        return (bool) ($user && $user->root_admin);
    }
}
