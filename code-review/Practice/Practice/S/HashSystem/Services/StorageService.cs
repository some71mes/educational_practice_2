using System;
using System.Collections.Generic;
using System.IO;
using HashSystem.Models;

namespace HashSystem.Services
{
    /// <summary>
    /// Сохраняет и загружает данные в текстовые файлы
    /// </summary>
    public class StorageService
    {
        /// <summary>
        /// Сохраняет список пользователей в файл
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <param name="users">Список пользователей</param>
        public void SaveCredentials(string filePath, List<UserCredential> users)
        {
            var lines = new List<string>();
            foreach (var user in users)
            {
                lines.Add($"{user.Username}|{user.PasswordHash}|{user.Salt}|{user.Algorithm}|" +
                         $"{user.CreatedAt}|{user.FailedAttempts}|{user.IsLocked}");
            }

            var dir = Path.GetDirectoryName(filePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
                Directory.CreateDirectory(dir);

            File.WriteAllLines(filePath, lines);
        }

        /// <summary>
        /// Загружает пользователей из файла
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <returns>Список пользователей</returns>
        /// <remarks>Пропускает кривые строки</remarks>
        public List<UserCredential> LoadCredentials(string filePath)
        {
            var users = new List<UserCredential>();
            var lines = File.ReadAllLines(filePath);

            foreach (var line in lines)
            {
                if (string.IsNullOrWhiteSpace(line)) continue;

                var parts = line.Split('|');
                if (parts.Length < 7) continue;

                var user = new UserCredential(
                    parts[0].Trim(), parts[1].Trim(), parts[2].Trim(), parts[3].Trim()
                );

                if (int.TryParse(parts[5], out int attempts)) user.FailedAttempts = attempts;
                if (bool.TryParse(parts[6], out bool locked)) user.IsLocked = locked;

                users.Add(user);
            }
            return users;
        }

        /// <summary>
        /// Сохраняет записи о файлах
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <param name="records">Список записей</param>
        public void SaveFileRecords(string filePath, List<FileRecord> records)
        {
            var lines = new List<string>();
            foreach (var record in records)
            {
                lines.Add($"{record.FilePath}|{record.OriginalHash}|{record.Algorithm}|" +
                         $"{record.FileSize}|{record.RegisteredAt}");
            }

            var dir = Path.GetDirectoryName(filePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
                Directory.CreateDirectory(dir);

            File.WriteAllLines(filePath, lines);
        }

        /// <summary>
        /// Загружает записи о файлах
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <returns>Список записей</returns>
        public List<FileRecord> LoadFileRecords(string filePath)
        {
            var records = new List<FileRecord>();
            var lines = File.ReadAllLines(filePath);

            foreach (var line in lines)
            {
                if (string.IsNullOrWhiteSpace(line)) continue;

                var parts = line.Split('|');
                if (parts.Length < 5) continue;

                var record = new FileRecord(
                    parts[0].Trim(), parts[1].Trim(), parts[2].Trim(),
                    long.Parse(parts[3].Trim())
                );
                records.Add(record);
            }
            return records;
        }

        /// <summary>
        /// Сохраняет логи операций
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <param name="logs">Список логов</param>
        public void SaveLogs(string filePath, List<HashLog> logs)
        {
            var lines = new List<string>();
            foreach (var log in logs)
            {
                lines.Add($"{log.Id}|{log.Operation}|{log.Algorithm}|" +
                         $"{log.Success}|{log.Timestamp}|{log.ResultHash}|{log.ErrorMessage}");
            }

            var dir = Path.GetDirectoryName(filePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
                Directory.CreateDirectory(dir);

            File.WriteAllLines(filePath, lines);
        }

        /// <summary>
        /// Загружает логи из файла
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <returns>Список логов</returns>
        /// <exception cref="FileNotFoundException">Если файл не найден</exception>
        public List<HashLog> LoadLogs(string filePath)
        {
            if (!File.Exists(filePath)) throw new FileNotFoundException("Файл логов не найден", filePath);

            var logs = new List<HashLog>();
            var lines = File.ReadAllLines(filePath);

            foreach (var line in lines)
            {
                if (string.IsNullOrWhiteSpace(line)) continue;

                var parts = line.Split('|');
                if (parts.Length < 7) continue;

                var log = new HashLog(parts[0].Trim(), parts[1].Trim(),
                                     parts[2].Trim(), parts[5].Trim())
                {
                    Success = bool.Parse(parts[3].Trim()),
                    Timestamp = DateTime.Parse(parts[4].Trim()),
                    ResultHash = parts[5].Trim(),
                    ErrorMessage = parts[6].Trim()
                };
                logs.Add(log);
            }
            return logs;
        }
    }
}