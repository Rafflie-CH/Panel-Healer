<?php

namespace App\Http\Controllers\Nusantara;

use App\Http\Controllers\Controller;
use App\Services\Nusantara\SystemUpdater;
use App\Services\Nusantara\ThemeUpdater;
use Illuminate\Http\Request;
use Throwable;

class ThemeUpdateController extends Controller
{
    public function __construct(private ThemeUpdater $updater, private SystemUpdater $system) {}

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

    public function systemStatus(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        return response()->json($this->system->status());
    }

    public function systemAuto(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        $target = $request->input('target') === 'agents' ? 'agents' : 'panel';
        $this->system->setAuto($target, $request->boolean('enabled'));

        return response()->json(['ok' => true, 'target' => $target, 'auto' => $request->boolean('enabled')]);
    }

    public function systemUpdate(Request $request)
    {
        if (!$this->admin($request)) {
            return response()->json(['error' => 'forbidden'], 403);
        }

        $target = (string) $request->input('target', 'all');
        $out = [];

        try {
            if (in_array($target, ['agents', 'all'], true)) {
                $out['agents'] = $this->system->updateAgents();
            }
            if (in_array($target, ['panel', 'all'], true)) {
                $out['panel'] = $this->system->updatePanel();
            }
            if ($target === 'theme' || $target === 'all') {
                $out['theme'] = $this->updater->update((bool) $request->boolean('force'));
            }
        } catch (Throwable $e) {
            return response()->json(['error' => 'update_failed', 'message' => $e->getMessage()], 500);
        }

        $messages = [];
        foreach (['theme', 'panel', 'agents'] as $key) {
            if (!empty($out[$key]['message'])) {
                $messages[] = $out[$key]['message'];
            }
        }

        return response()->json([
            'ok' => true,
            'result' => $out,
            'message' => $messages ? implode(' ', $messages) : 'Update udh dijalanin.',
        ]);
    }

    private function admin(Request $request): bool
    {
        $user = $request->user();

        return (bool) ($user && $user->root_admin);
    }
}
