<?php

namespace App\Data;

use App\Exceptions\InterviewerException;

final readonly class SessionSummary
{
    /**
     * @param  list<string>  $strengths
     * @param  list<array{topic: string, action: string}>  $priorities
     */
    public function __construct(
        public string $overview,
        public array $strengths,
        public array $priorities,
    ) {}

    /** @param  array<string, mixed>  $data */
    public static function fromArray(array $data): self
    {
        $overview = Clean::text($data['overview'] ?? '');
        if ($overview === '') {
            throw new InterviewerException('Nhận xét buổi phỏng vấn bị trống.');
        }

        $priorities = [];
        foreach (is_array($data['priorities'] ?? null) ? $data['priorities'] : [] as $item) {
            $action = is_array($item) ? Clean::text($item['action'] ?? '') : '';
            if ($action !== '') {
                $priorities[] = ['topic' => Clean::text($item['topic'] ?? ''), 'action' => $action];
            }
        }

        return new self($overview, Clean::list($data['strengths'] ?? []), array_slice($priorities, 0, 5));
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return ['overview' => $this->overview, 'strengths' => $this->strengths, 'priorities' => $this->priorities];
    }
}
