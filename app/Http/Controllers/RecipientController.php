<?php

namespace App\Http\Controllers;

use App\Models\Recipient;
use App\Models\Distribution;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class RecipientController extends Controller
{
    public function index(Request $request)
    {
        $recipients = DB::table('recipient as r')
            ->leftJoin('distribution as d', 'r.recipient_id', '=', 'd.recipient_id')
            ->select(
                'r.recipient_id',
                'r.recipient_type',
                'r.organization_name',
                'r.contact_person',
                'r.phone',
                'r.address',
                'r.donor_visibility_consented',
                DB::raw('COUNT(d.distribution_id) as garments_logged')
            )
            ->groupBy('r.recipient_id', 'r.recipient_type', 'r.organization_name', 'r.contact_person', 'r.phone', 'r.address', 'r.donor_visibility_consented')
            ->orderBy('r.recipient_id', 'desc')
            ->get()
            ->map(function ($r) {
                $recipientType = $r->recipient_type ?: 'Shelter';
                return [
                    'recipient_id' => $r->recipient_id,
                    'recipient_type' => $recipientType,
                    'organization_name' => $r->organization_name,
                    'contact_person' => $r->contact_person,
                    'phone' => $r->phone,
                    'address' => $r->address,
                    'donor_visibility_consented' => (bool) $r->donor_visibility_consented,
                    'status' => 'Active',
                    'garments_logged' => (int) $r->garments_logged,
                ];
            });

        return Inertia::render('Recipients/Index', [
            'recipients' => $recipients->values()->all(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'organization_name' => 'required|string|max:100',
            'contact_person' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:255',
            'recipient_type' => 'required|in:Shelter,Family',
            'donor_visibility_consented' => ['sometimes', 'boolean'],
        ]);

        Recipient::create([
            'organization_name' => $validated['organization_name'],
            'recipient_type' => $validated['recipient_type'],
            'contact_person' => $validated['contact_person'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'address' => $validated['address'] ?? null,
            'donor_visibility_consented' => $validated['donor_visibility_consented'] ?? false,
        ]);

        return redirect()->back()->with('success', 'Recipient registered successfully!');
    }

    public function updateDonorVisibility(Request $request, Recipient $recipient)
    {
        $validated = $request->validate([
            'donor_visibility_consented' => ['required', 'boolean'],
        ]);

        $recipient->update([
            'donor_visibility_consented' => $validated['donor_visibility_consented'],
        ]);

        return redirect()->back()->with('success', 'Recipient sharing preference updated.');
    }
}
