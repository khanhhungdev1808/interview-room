<?php

namespace App\Enums;

enum Track: string
{
    case Vue = 'vue';
    case React = 'react';
    case Laravel = 'laravel';
    case Spring = 'spring';
    case Sql = 'sql';
    case Web = 'web';
    case Oop = 'oop';
    case Dsa = 'dsa';
    case Git = 'git';
    case Devops = 'devops';
    case Node = 'node';
    case Data = 'data';
    case System = 'system';
    case Ai = 'ai';
    case Hr = 'hr';

    public function label(): string
    {
        return match ($this) {
            self::Vue => 'Vue',
            self::React => 'React',
            self::Laravel => 'Laravel',
            self::Spring => 'Spring Boot',
            self::Sql => 'SQL và database',
            self::Web => 'Nền tảng web',
            self::Oop => 'OOP và Java',
            self::Dsa => 'Cấu trúc dữ liệu và giải thuật',
            self::Git => 'Git và GitHub',
            self::Devops => 'DevOps',
            self::Node => 'TypeScript và Node.js',
            self::Data => 'PostgreSQL và Redis',
            self::System => 'Kafka và hệ thống phân tán',
            self::Ai => 'AI cho lập trình viên',
            self::Hr => 'Hành vi và HR',
        };
    }
}
