<?php

namespace App\Http\Controllers\Nusantara;

use App\Http\Controllers\Controller;
use App\Models\Server;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DevStudioController extends Controller
{
    /**
     * Renders the Nusantara Dev Studio: a file editor with an AI agent that can
     * read and write the user's server files through the panel client API.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $serverIds = DB::table('subusers')
            ->where('user_id', $user->id)
            ->pluck('server_id')
            ->all();

        $query = Server::query()->where(function ($q) use ($user, $serverIds) {
            $q->where('owner_id', $user->id);
            if (count($serverIds) > 0) {
                $q->orWhereIn('id', $serverIds);
            }
            if ($user->root_admin) {
                $q->orWhereNotNull('id');
            }
        });

        $servers = $query->orderBy('name')->limit(120)->get(['id', 'uuid', 'name', 'owner_id'])
            ->map(fn (Server $server) => [
                'uuid' => $server->uuid,
                'name' => $server->name,
                'admin' => $user->root_admin && $server->owner_id !== $user->id,
            ])
            ->values();

        // Short-lived page token used only by this page to talk to /api/client.
        // Keep a single page token per user: prune older Dev Studio tokens.
        \DB::table("api_keys")->where("user_id", $user->id)->where("memo", "like", "dev-studio:%")->delete();
        $token = $user->createToken('dev-studio:'.now()->toDateTimeString(), [])->plainTextToken;

        return view('nusantara.dev-studio', [
            'servers' => $servers,
            'token' => $token,
            'username' => $user->username,
        ]);
    }
}
